// Line icons for each lab, shared by the home path and topic pages.
export function getLabIconSvg(labId) {
  switch (labId) {
    case 'gears':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="10.5" cy="16" r="5.5" />
        <circle cx="10.5" cy="16" r="2" fill="currentColor" />
        <circle cx="20" cy="9.5" r="4" stroke="#c9470a" />
        <path d="M10.5 8v2M10.5 22v2M2.5 16h2M16.5 16h2" stroke-linecap="round" />
      </svg>`;
    case 'torque':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 17h20" />
        <path d="M14 17l-3.5 6h7L14 17z" fill="currentColor" fill-opacity="0.16" />
        <path d="M7 8v7M7 15l-2.5-2.5M7 15l2.5-2.5" stroke="#2353c4" />
        <path d="M21 10v5M21 15l-2-2M21 15l2-2" stroke="#c9470a" />
      </svg>`;
    case 'hydraulics':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 7v14h18V9" />
        <path d="M9 7v10h10V9" />
        <path d="M5 14h4M19 15h4" stroke="#0b7285" />
        <path d="M7 4v5M7 9l-2-2M7 9l2-2" stroke="#2353c4" />
        <path d="M21 10V5M21 5l-2 2M21 5l2 2" stroke="#c9470a" />
      </svg>`;
    case 'waves':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 15c2.2-6 4.4-6 6.6 0s4.4 6 6.6 0 4.4-6 6.6 0 2.2 3 2.2 0" stroke="#0b7285" />
        <circle cx="9.6" cy="10.5" r="2" fill="#2353c4" stroke="none" />
        <circle cx="16.2" cy="19.5" r="2" fill="#c9470a" stroke="none" />
      </svg>`;
    case 'vex-iq-drivetrain':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="4" y="9" width="20" height="8" rx="3" />
        <circle cx="9" cy="19" r="3.5" stroke="#2353c4" />
        <circle cx="19" cy="19" r="3.5" stroke="#c9470a" />
        <path d="M12 6l4 0M14 4v4" stroke="#0b7285" />
      </svg>`;
    case 'vex-iq-arm':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 23V8M4 23h8" />
        <path d="M6 15l14-6" stroke="#2353c4" stroke-width="2.4" />
        <path d="M6 9l8 3" stroke="#c9470a" />
        <rect x="19" y="6" width="5" height="5" rx="1" stroke="#c9470a" />
      </svg>`;
    case 'vex-iq-pid':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 21h20" />
        <path d="M4 10h20" stroke="#15784f" stroke-dasharray="3 2" />
        <path d="M4 21c3-11 6-14 10-12 3 1.5 5 1 10 1" stroke="#2353c4" />
      </svg>`;
    case 'beam':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 14c7 4 15 4 22 0" stroke-width="3" />
        <path d="M5 17l-2.5 5h5L5 17zM23 17l-2.500 5h5L23 17z" fill="currentColor" fill-opacity="0.16" />
        <path d="M14 4v8M14 12l-2.500-2.500M14 12l2.500-2.500" stroke="#2353c4" />
      </svg>`;
    case 'circuit':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 9H4v13h7M17 22h7V9h-5M11 18v8M15 20v4" />
        <circle cx="14" cy="9" r="5" stroke="#c9470a" />
        <path d="M11.500 6.500l5 5M16.500 6.500l-5 5" stroke="#c9470a" />
      </svg>`;
    case 'heat':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="11" y="3" width="6" height="22" fill="currentColor" fill-opacity="0.16" />
        <path d="M2 9h6M2 14h6M2 19h6" stroke="#c9470a" />
        <path d="M20 14h5M25 14l-2.500-2.500M25 14l-2.500 2.500" stroke="#2353c4" />
      </svg>`;
    case 'logic':
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 6h5a8 8 0 0 1 0 16H9z" fill="currentColor" fill-opacity="0.16" />
        <path d="M3 10h6M3 18h6" stroke="#2353c4" />
        <path d="M22 14h4" stroke="#c9470a" />
      </svg>`;
    default:
      return `<svg viewBox="0 0 28 28" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="14" cy="14" r="8" />
      </svg>`;
  }
}
