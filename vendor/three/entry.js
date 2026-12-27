// Source of three.min.js: only the parts of three.js 0.188.0 this site uses.
// Rebuild: npm i --no-save three@0.188.0 esbuild && npx esbuild vendor/three/entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=vendor/three/three.min.js
export {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CurvePath, CylinderGeometry, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Group, HemisphereLight, InstancedMesh, LineCurve3, Matrix4, Mesh, MeshStandardMaterial, PCFShadowMap,
  Path, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion, Scene, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';
