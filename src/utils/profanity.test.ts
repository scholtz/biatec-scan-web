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
    ["SHITASS", "S***A**"],
    ["FUCKASS", "F***A**"],
    ["BlowJob", "B******"],
    ["AssHoles", "A******s"],
    ["SHITcoin", "S***coin"],
    ["FUCKing", "F***ing"],
    ["fúck", "f***"],
    ["fu\u0301ck", "f****"],
    ["fu\u200Bck", "f****"],
    ["нахуй", "нах**"],
    ["СуперХуй", "СуперХ**"],
    ["МегаХуйCoin", "МегаХ**Coin"],
    ["fuCKYOU", "f***YOU"],
    ["fUcKyOu", "f***yOu"],
    ["sHiTcOiN", "s***cOiN"],
    ["ShutTheFuCKUP", "ShutTheF***UP"],
    ["Nazis", "N****"],
    ["a55", "a**"],
    ["заебать", "зае****"],
    ["他妈的", "他**"],
    ["5h1t", "5***"],
    ["Cumshot", "C******"],
    ["ABCDEFGHIJKLMNOPQRSTUVWXYZFUCKABCDEFGHIJKLMNOPQRSTUV", "ABCDEFGHIJKLMNOPQRSTUVWXYZF***ABCDEFGHIJKLMNOPQRSTUV"],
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
    "Yoshito",
    "Takeshita",
    "horný limit",
    "Horná",
    "v nudě",
    "bitchat",
    "https://bitcharts.com",
    "не надо колебаться",
    "погребать",
    "хлебать",
    "他妈妈的朋友",
    "OpenISP",
    "BitCHF",
    "Booboo coin",
    "BOOBOO",
    "Dikshit",
    "Kshitij",
    "Shital",
    "Shitij",
    "NewsHitNFT",
    "LetsHitDEX",
    "DogsHitV2",
    "Matsushita",
    "Ashita",
    "Nishit",
    "Snigger",
    "Penistone",
    "pussywillow",
    "NFT455",
    "Room455",
    "Series455A",
    "Block 53x",
    "0xdeadbeef455a",
    "0xab455cd",
    "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
    "Harshit",
    "BitChain",
    "bitchain",
    "OpenIsland",
    "CashIt",
    "PopOrNot",
    "застрахуй",
    "FUCKSHITQQUOE3Z5RSLKI7CEGHSDBFJBWMJCVOY4HFWNGW3OYJULOILKLY",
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

  it("handles large on-chain values quickly", () => {
    const started = performance.now();
    maskProfanity("aB".repeat(16_000));
    maskProfanity("s".repeat(32_000));
    // Shapes that reach the camel-case test.
    maskProfanity(`${"1234567890".repeat(4)}fuCK`);
    maskProfanity(`${"1234567890".repeat(4)}sHiT`);
    maskProfanity("BlowJob".repeat(4_000));
    expect(performance.now() - started).toBeLessThan(500);
  });
});
