export const type = 'sceneChanged';
export const reduce = (s, { scene }) => ({ ...s, scene: { ...s.scene, ...scene } });
