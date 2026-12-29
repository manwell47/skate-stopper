export const playSkidSound = () => {
  const audio = new Audio('/skid.mp3');
  audio.volume = 0.5;
  audio.play().catch(() => {});
};
