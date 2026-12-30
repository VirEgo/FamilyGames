// Display the same seasonal artwork as the individual games. This is purely
// cosmetic and does not change the stored choice inside either game.
const today = new Date();
if (today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 14)) {
  for (const image of document.querySelectorAll('img[data-winter-src]')) {
    image.src = image.dataset.winterSrc;
  }
}
