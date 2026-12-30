// the page held still behind a big player, with the scrollbar's width kept so nothing jumps sideways
export function scrollLock() {
  const { style } = document.documentElement;
  let was = null;
  return {
    lock() {
      if (was) return;
      const gap = Math.max(0, innerWidth - document.documentElement.clientWidth);
      was = { overflow: style.overflow, pad: style.paddingRight };
      style.overflow = 'hidden';
      if (gap) style.paddingRight = `${gap}px`;
    },
    unlock() {
      if (!was) return;
      style.overflow = was.overflow;
      style.paddingRight = was.pad;
      was = null;
    },
  };
}
