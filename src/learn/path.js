// The learning path: ordered units, each a list of lab ids that also have a lesson.
import { getLabById } from '../labs/registry.js';
import { torque, gears, hydraulics } from './lessons/mechanical.js';
import { beam, circuit, logic } from './lessons/structure-electric.js';
import { heat, waves } from './lessons/energy.js';
import { drivetrain, arm, pid } from './lessons/robotics.js';

export const LESSONS = Object.freeze({
  torque, gears, hydraulics, beam, circuit, logic, heat, waves,
  'vex-iq-drivetrain': drivetrain,
  'vex-iq-arm': arm,
  'vex-iq-pid': pid,
});

export const UNITS = Object.freeze([
  { id: 'machines', title: 'แรงและเครื่องกล', about: 'เริ่มที่นี่ถ้าไม่เคยเรียนมาก่อน เรื่องแรงบิดจะได้ใช้ต่อในหน่วยโครงสร้างและหุ่นยนต์', topics: ['torque', 'gears', 'hydraulics'] },
  { id: 'structures', title: 'โครงสร้าง', about: 'ทำให้สิ่งก่อสร้างรับน้ำหนักได้โดยไม่หักและไม่แอ่น', topics: ['beam'] },
  { id: 'electric', title: 'ไฟฟ้าและดิจิทัล', about: 'จากหลอดไฟดวงเดียวถึงวงจรที่บวกเลขได้', topics: ['circuit', 'logic'] },
  { id: 'energy', title: 'ความร้อนและการสั่น', about: 'พลังงานเดินทางผ่านผนังและตัวกลางอย่างไร', topics: ['heat', 'waves'] },
  { id: 'robots', title: 'หุ่นยนต์', about: 'เอาเฟือง แรงบิด และการควบคุมมารวมในหุ่นยนต์ VEX IQ', topics: ['vex-iq-drivetrain', 'vex-iq-arm', 'vex-iq-pid'] },
]);

export const TOPIC_ORDER = Object.freeze(UNITS.flatMap((u) => u.topics));

export const unitOf = (topicId) => UNITS.find((u) => u.topics.includes(topicId)) ?? null;

export function neighbours(topicId) {
  const i = TOPIC_ORDER.indexOf(topicId);
  return {
    prev: i > 0 ? getLabById(TOPIC_ORDER[i - 1]) : null,
    next: i >= 0 && i < TOPIC_ORDER.length - 1 ? getLabById(TOPIC_ORDER[i + 1]) : null,
  };
}
