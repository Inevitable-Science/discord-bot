import { Choice } from "./types";

interface ConfigInterface {
  serverId: string;
  daoName: string;
  tokenName: string;
}

export const X_ACCOUNTS: string[] = [
  "inevitablesci",
  "cryodao",
  "daohydra",
  "ErectusDAO",
  "thecryorat"
];

export const DAOS: string[] = [
  "HydraDAO",
  "CryoDAO",
  "ErectusDAO",
  "CryoRat"
] as const;

export const TOKENS: string[] = [
  "hydra",
  "cryo",
  "yuge",
  "cryorat"
];

export const MAPPED_TOKENS = {
  hydradao: "hydra",
  cryodao: "cryo",
  erectusdao: "yuge",
  cryorat: "cryorat"
};

export const MAPPED_PROJECT_ENDPOINTS = {
  hydradao: "/project/hydradao",
  cryodao: "/project/cryodao",
  erectusdao: "/project/yuge",
  cryorat: "/project/cryorat"
}

export type MAP_TOKEN_KEY_TYPE = keyof typeof MAPPED_TOKENS;

export const CONFIG: ConfigInterface[] = [
  {
    serverId: "123",
    daoName: "",
    tokenName: ""
  }
];