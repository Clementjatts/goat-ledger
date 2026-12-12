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
    title: "Cristiano Ronaldo Croatia v Portugal 2 July 2026-075",
    author: "Bryan Berlin",
    licence: "CC BY-SA 4.0",
    licenceHref: "https://creativecommons.org/licenses/by-sa/4.0",
    fileHref: "https://commons.wikimedia.org/wiki/File:Cristiano_Ronaldo_Croatia_v_Portugal_2_July_2026-075.jpg",
    shareAlike: true,
  },
  {
    player: "Lionel Messi",
    title: "Leo Messi, Argentina v Egypt, 7 July 2026",
    author: "Bryan Berlin",
    licence: "CC BY-SA 4.0",
    licenceHref: "https://creativecommons.org/licenses/by-sa/4.0",
    fileHref: "https://commons.wikimedia.org/wiki/File:Leo_Messi_Argentina_v_Egypt_7_July_2026-1.jpg",
    shareAlike: true,
  },
];
