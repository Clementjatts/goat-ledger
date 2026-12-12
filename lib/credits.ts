export type PhotoCredit = {
  player: string;
  title: string;
  author: string;
  licence: string;
  licenceHref: string;
  fileHref: string;
  shareAlike: boolean;
};

export const PHOTO_CREDITS: PhotoCredit[] = [
  {
    player: "Cristiano Ronaldo",
    title: "Cristiano Ronaldo Croatia v Portugal 2 July 2026-075 (cropped)",
    author: "Bryan Berlin",
    licence: "CC BY-SA 4.0",
    licenceHref: "https://creativecommons.org/licenses/by-sa/4.0",
    fileHref: "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_Croatia_v_Portugal_2_July_2026-075_(cropped).jpg",
    shareAlike: true,
  },
  {
    player: "Lionel Messi",
    title: "Lionel-Messi-Argentina-2022-FIFA-World-Cup sharpness",
    author: "Hossein Zohrevand",
    licence: "CC BY 4.0",
    licenceHref: "https://creativecommons.org/licenses/by/4.0",
    fileHref: "https://commons.wikimedia.org/wiki/File:Lionel-Messi-Argentina-2022-FIFA-World-Cup_sharpness.jpg",
    shareAlike: false,
  },
];
