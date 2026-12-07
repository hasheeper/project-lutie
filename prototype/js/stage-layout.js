export const STAGE_WIDTH = 1820;
export const STAGE_HEIGHT = 1024;

export function fitStage(stage) {
  const scale = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
  stage.style.width = STAGE_WIDTH + 'px';
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  return scale;
}
