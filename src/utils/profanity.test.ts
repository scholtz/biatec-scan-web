import { describe, expect, it } from "vitest";
import { maskProfanity } from "./profanity";

describe("maskProfanity", () => {
  it.each([
    ["Fast As Fuck", "Fast As F***"],
    ["FUCK", "F***"],
    ["ShutTheFuckUp", "ShutTheF***Up"],
    ["DEEPFUCKINGVALUE", "DEEPF***INGVALUE"],
    ["fuuuuck", "f******"],
    ["$hit", "$***"],
    ["Sh1t", "S***"],
    ["$ASS", "$A**"],
    ["AssCoin", "A**Coin"],
    ["ASSCOIN", "A**COIN"],
    ["TitCoin", "T**Coin"],
    ["Big Titty Coin", "Big T**** Coin"],
    ["Anal Punishment Token", "A*** Punishment Token"],
    ["PORN / SEX", "P*** / S**"],
    ["FukIt", "F****"],
    ["CRAZYCOCK", "C********"],
    ["NiggaLarpAi", "N****LarpAi"],
    ["Kurva", "K****"],
    ["ПИЗДА", "П***А"],
    ["傻逼币", "傻*币"],
    ["( . Y . ) BOOBS", "( . Y . ) B***S"],
  ])("masks %s", (input, expected) => {
    expect(maskProfanity(input)).toBe(expected);
  });

  it.each([
    "Class Tokens",
    "Asset Coin",
    "DigitylAssetz DAO",
    "Analog Artisans",
    "Alpha Numeric Universal Systems",
    "Arnold Classic",
    "Cocktail",
    "Peacock Hancock",
    "BassCoin",
    "Title Deed",
    "Essex Sussex",
    "Document",
    "Scunner Swank",
    "Shitake Mushroom",
    "Hashito",
    "Grape Rapeseed",
    "455",
    "USDC",
    "Algorand",
    "",
  ])("leaves %s alone", (input) => {
    expect(maskProfanity(input)).toBe(input);
  });

  it("is idempotent and keeps the length in code points", () => {
    const once = maskProfanity("Golden💩 Shit Coin");
    expect(once).toBe("Golden💩 S*** Coin");
    expect(maskProfanity(once)).toBe(once);
  });
});
