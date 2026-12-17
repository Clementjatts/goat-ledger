import type { PlayerId } from "@/lib/data";

// Biographical facts for the profile pages. Every fact carries the ids of the
// sources that state it, and each fact was checked against at least two of
// them on 17 December 2026. Career totals are not typed here: the profile page
// reads them from the generated goal and assist logs.

export type ProfileSource = { id: string; label: string; url: string };

export type ProfileFact = { label: string; value: string; note?: string; sources: string[] };

export type ClubSpell = {
  club: string;
  // The team name in the generated logs.
  team: string;
  from: number;
  // Null while the spell is current.
  to: number | null;
  sources: string[];
};

export type Debut = { label: string; date: string; text: string; sources: string[] };

export type PlayerProfile = {
  fullName: string;
  fullNameNote?: { text: string; sources: string[] };
  fullNameSources: string[];
  born: string;
  bornSources: string[];
  birthplace: string;
  birthplaceSources: string[];
  facts: ProfileFact[];
  clubs: ClubSpell[];
  nation: { team: string; from: number; to: number | null; sources: string[] };
  debuts: Debut[];
  sources: ProfileSource[];
};

export const PROFILES: Record<PlayerId, PlayerProfile> = {
  ronaldo: {
    fullName: "Cristiano Ronaldo dos Santos Aveiro",
    fullNameSources: ["wiki", "realmadrid"],
    born: "1985-02-05",
    bornSources: ["wiki", "realmadrid"],
    birthplace: "Funchal, Madeira, Portugal",
    birthplaceSources: ["wiki", "realmadrid"],
    facts: [
      { label: "Nationality", value: "Portuguese", sources: ["wiki", "realmadrid"] },
      { label: "Position", value: "Forward", sources: ["wiki", "realmadrid"] },
      { label: "Current club", value: "Al-Nassr, No. 7", note: "Saudi Pro League, since 2023", sources: ["wiki", "ledger"] },
    ],
    clubs: [
      { club: "Sporting CP", team: "Sporting CP", from: 2002, to: 2003, sources: ["wiki", "uefa-sporting-debut"] },
      { club: "Manchester United", team: "Manchester United", from: 2003, to: 2009, sources: ["wiki", "ledger"] },
      { club: "Real Madrid", team: "Real Madrid", from: 2009, to: 2018, sources: ["wiki", "realmadrid"] },
      { club: "Juventus", team: "Juventus FC", from: 2018, to: 2021, sources: ["wiki", "ledger"] },
      { club: "Manchester United", team: "Manchester United", from: 2021, to: 2022, sources: ["wiki", "ledger"] },
      { club: "Al-Nassr", team: "Al-Nassr FC", from: 2023, to: null, sources: ["wiki", "ledger"] },
    ],
    nation: { team: "Portugal", from: 2003, to: 2026, sources: ["wiki", "nbc-retire", "fox-retire"] },
    debuts: [
      {
        label: "Senior debut",
        date: "2002-08-14",
        text: "Sporting CP v Inter, Champions League qualifier. Came on just before the hour in a 0–0 draw.",
        sources: ["uefa-sporting-debut"],
      },
      {
        label: "Portugal debut",
        date: "2003-08-20",
        text: "Portugal v Kazakhstan in Chaves, a 1–0 win. Second-half substitute.",
        sources: ["wiki", "uefa-portugal-debut"],
      },
      {
        label: "Left Portugal duty",
        date: "2026-11-05",
        text: "Announced his international retirement in a video message, handing back the No. 7 shirt.",
        sources: ["nbc-retire", "fox-retire"],
      },
    ],
    sources: [
      { id: "wiki", label: "Wikipedia, Cristiano Ronaldo", url: "https://en.wikipedia.org/wiki/Cristiano_Ronaldo" },
      { id: "realmadrid", label: "Real Madrid, football legends", url: "https://www.realmadrid.com/en-US/the-club/history/football-legends/cristiano-ronaldo-dos-santos-aveiro" },
      { id: "uefa-sporting-debut", label: "UEFA, Ronaldo's Sporting debut", url: "https://www.uefa.com/uefachampionsleague/news/023c-0e976af10937-6aed2a57b183-1000--memories-of-ronaldo-s-debut-on-this-day-in-2002/" },
      { id: "uefa-portugal-debut", label: "UEFA, Portugal v Kazakhstan 2003", url: "https://www.uefa.com/uefaeuro/history/news/0254-0d7b32ff2fb7-e5f439f50815-1000--kazakhs-push-portugal-close/" },
      { id: "nbc-retire", label: "NBC Sports, 5 November 2026", url: "https://www.nbcsports.com/soccer/news/cristiano-ronaldo-announces-international-retirement-from-portugal" },
      { id: "fox-retire", label: "FOX Sports, 5 November 2026", url: "https://www.foxsports.com/stories/soccer/cristiano-ronaldo-retirement-world-cup-fifa" },
      { id: "ledger", label: "This ledger's match log", url: "/goals/ronaldo/" },
    ],
  },
  messi: {
    fullName: "Lionel Andrés Messi",
    fullNameNote: {
      text: "His mother is Celia Cuccittini. FC Barcelona's player register adds her surname to his name, spelled Cuccitini there.",
      sources: ["wiki", "fcb-register"],
    },
    fullNameSources: ["wiki", "fcb-archive"],
    born: "1987-06-24",
    bornSources: ["wiki", "fcb-register", "fcb-archive"],
    birthplace: "Rosario, Santa Fe, Argentina",
    birthplaceSources: ["wiki", "fcb-register"],
    facts: [
      {
        label: "Nationality",
        value: "Argentine",
        note: "Also a Spanish citizen since 26 September 2005",
        sources: ["wiki", "wiki-career", "uefa-citizenship"],
      },
      { label: "Position", value: "Forward", sources: ["wiki", "fcb-archive"] },
      { label: "Current club", value: "Inter Miami, No. 10", note: "MLS, since 2023. Contract runs through 2028", sources: ["wiki", "mls-contract"] },
    ],
    clubs: [
      { club: "Barcelona", team: "FC Barcelona", from: 2004, to: 2021, sources: ["wiki", "fcb-register"] },
      { club: "Paris Saint-Germain", team: "Paris Saint-Germain", from: 2021, to: 2023, sources: ["wiki", "ledger"] },
      { club: "Inter Miami", team: "Inter Miami CF", from: 2023, to: null, sources: ["wiki", "mls-contract"] },
    ],
    nation: { team: "Argentina", from: 2005, to: 2026, sources: ["wiki", "espn-retire"] },
    debuts: [
      {
        label: "Senior debut",
        date: "2004-10-16",
        text: "Espanyol v Barcelona in La Liga, a 1–0 away win, at 17.",
        sources: ["wiki-career", "fcb-archive"],
      },
      {
        label: "Argentina debut",
        date: "2005-08-17",
        text: "Friendly against Hungary. Came on in the second half and was sent off moments later.",
        sources: ["wiki-career", "cbs-debut"],
      },
      {
        label: "Left Argentina duty",
        date: "2026-08-31",
        text: "Announced his international retirement in an Instagram post.",
        sources: ["espn-retire", "wiki-career"],
      },
    ],
    sources: [
      { id: "wiki", label: "Wikipedia, Lionel Messi", url: "https://en.wikipedia.org/wiki/Lionel_Messi" },
      { id: "wiki-career", label: "Wikipedia, Career of Lionel Messi", url: "https://en.wikipedia.org/wiki/Career_of_Lionel_Messi" },
      { id: "fcb-register", label: "FC Barcelona player register", url: "https://players.fcbarcelona.com/en/player/548-messi-lionel-andres-messi-cuccitini" },
      { id: "fcb-archive", label: "FC Barcelona squad archive, 2010/11", url: "https://arxiu.fcbarcelona.cat/web/english/futbol/temporada_10-11/plantilla/jugadors/messi.html" },
      { id: "uefa-citizenship", label: "UEFA, 27 September 2005", url: "https://www.uefa.com/uefachampionsleague/news/0257-0de68432983d-9db4a38e7bbe-1000--messi-goes-native-for-barca" },
      { id: "cbs-debut", label: "CBS Sports, Messi's Argentina debut", url: "https://www.cbssports.com/general/news/on-this-date-lionel-messi-debuts-for-argentina-national-team-gets-a-red" },
      { id: "espn-retire", label: "ESPN, 31 August 2026", url: "https://www.espn.com/soccer/story/_/id/49266819/lionel-messi-argentina-international-retirement-world-cup-copa-america" },
      { id: "mls-contract", label: "MLS, contract extension", url: "https://www.mlssoccer.com/news/lionel-messi-extends-inter-miami-contract-through-2028" },
      { id: "ledger", label: "This ledger's match log", url: "/goals/messi/" },
    ],
  },
};
