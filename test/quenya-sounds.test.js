/**
 * Tests of Quenya's rules of spelling and sound, `lib/quenya-sounds.js`,
 * which give a Quenya text its sounds, in the International Phonetic
 * Alphabet and in the codes of espeak-ng's Finnish voice, held to the
 * rules of `docs/language/quenya.md`; and of `lib/language-sounds.js`, which names
 * the languages that have such rules.
 * @module test/quenya-sounds.test
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { soundRulesOf } from "../lib/language-sounds.js";
import {
  RULES,
  soundsOfText,
  soundsOfWord,
  textAsEspeakCodes,
  textAsIpa,
} from "../lib/quenya-sounds.js";
import { RULES as SINDARIN_RULES } from "../lib/sindarin-sounds.js";
import { NoRuleError } from "../lib/spelling-sounds.js";

/**
 * A word's IPA.
 *
 * @param {string} word - The word
 * @returns {string} Its IPA
 */
function ipa(word) {
  return soundsOfWord(word).ipa;
}

/**
 * A word's codes for espeak-ng's Finnish voice.
 *
 * @param {string} word - The word
 * @returns {string} Its codes
 */
function codes(word) {
  return soundsOfWord(word).espeak;
}

describe("a Quenya word's sounds", () => {
  it("give c as k, qu as k and w, x as k and s, y as the consonant of yes, and h before t as the sound of loch", () => {
    assert.equal(ipa("telco"), "ˈtɛl.kɔ");
    assert.equal(ipa("Quenya"), "ˈkwɛ.nja");
    assert.equal(ipa("axo"), "ˈak.sɔ");
    assert.equal(ipa("yulma"), "ˈjul.ma");
    assert.equal(ipa("ohtar"), "ˈɔx.tar");
  });

  it("give hy and hw one sound each, þ and th the sound of s, and ng its g but at a word's start", () => {
    assert.equal(ipa("hyarmen"), "ˈçar.mɛn");
    assert.equal(ipa("hwesta"), "ˈʍɛs.ta");
    assert.equal(ipa("þúlë"), "ˈsuː.lɛ");
    assert.equal(ipa("thúlë"), "ˈsuː.lɛ");
    assert.equal(ipa("tengwar"), "ˈtɛŋɡ.war");
    assert.equal(ipa("ñoldo"), "ˈnɔl.dɔ");
    assert.equal(ipa("ngoldo"), "ˈnɔl.dɔ");
    assert.equal(ipa("anca"), "ˈaŋ.ka");
    assert.equal(ipa("ninquë"), "ˈniŋ.kwɛ");
  });

  it("give a long vowel its length, the long e and o closer than the short, and a vowel with a diaeresis its plain sound, on its own", () => {
    assert.equal(ipa("lúmë"), "ˈluː.mɛ");
    assert.equal(ipa("néna"), "ˈneː.na");
    assert.equal(ipa("óma"), "ˈoː.ma");
    assert.equal(ipa("Eärendil"), "ˌɛ.aˈrɛn.dil");
    assert.equal(ipa("Eressëa"), "ɛˈrɛs.sɛˌa");
  });

  it("give the six diphthongs one syllable each, and any other two vowels two", () => {
    assert.equal(ipa("nairë"), "ˈnai̯.rɛ");
    assert.equal(ipa("taurë"), "ˈtau̯.rɛ");
    assert.equal(soundsOfWord("oiolossëo").syllables, 5);
    assert.equal(soundsOfWord("cuivië").syllables, 3);
    assert.equal(soundsOfWord("leuca").syllables, 2);
    assert.equal(soundsOfWord("miulë").syllables, 2);
    assert.equal(soundsOfWord("tië").syllables, 2);
  });

  it("stress the first of two syllables, and of more the second from the end when it is heavy, else the third", () => {
    assert.equal(soundsOfWord("Eldar").stress, 1);
    assert.equal(ipa("Elessar"), "ɛˈlɛs.sar");
    assert.equal(ipa("Namárië"), "naˈmaː.riˌɛ");
    assert.equal(ipa("Valinor"), "ˈva.liˌnɔr");
    assert.equal(ipa("ancalima"), "aŋˈka.liˌma");
    assert.equal(ipa("unótimë"), "uˈnoː.tiˌmɛ");
  });

  it("count a consonant with y or w after it as two, so the syllable before it is heavy", () => {
    assert.equal(ipa("Calacirya"), "ˌka.laˈki.rja");
    assert.equal(ipa("ómaryo"), "oːˈma.rjɔ");
    assert.equal(ipa("ciryaquen"), "kiˈrja.kwɛn");
  });

  it("leave the short words that lean on the next word without a stress", () => {
    assert.equal(soundsOfWord("ar").stress, null);
    assert.equal(ipa("i"), "i");
    assert.equal(codes("mi"), "mI");
    assert.equal(soundsOfWord("ar").exception, false);
  });

  it("are refused for a word with a letter the rules do not cover, which the error names", () => {
    assert.throws(() => soundsOfWord("ezel"), NoRuleError);
    assert.throws(() => soundsOfWord("ezel"), /the letter "z" in "ezel"/);
  });
});

describe("a Quenya word's codes for espeak-ng's Finnish voice", () => {
  it("write the stress before the stressed vowel, a long vowel with its mark, and the short i of a syllable without the main stress as the voice's own", () => {
    assert.equal(codes("Isil"), "'isIl");
    assert.equal(codes("Valinor"), "v'alIn,or");
    assert.equal(codes("Namárië"), "nam'a:rI|,e");
    assert.equal(codes("lúmenna"), "lu:m'enna");
  });

  it("write a held p, t or k with the voice's mark of length, and any other held consonant twice", () => {
    assert.equal(codes("quettar"), "kv'et:ar");
    assert.equal(codes("lócco"), "l'o:k:o");
    assert.equal(codes("Elessar"), "el'essar");
    assert.equal(codes("yulma"), "j'ulma");
  });

  it("write the sounds Finnish has not as the nearest it has: w as v, hy as h and j, hw as h and v", () => {
    assert.equal(codes("Quenya"), "kv'enja");
    assert.equal(codes("vanwa"), "v'anva");
    assert.equal(codes("hyarmen"), "hj'armen");
    assert.equal(codes("hwesta"), "hv'esta");
    assert.equal(codes("tengwar"), "t'eNgvar");
    assert.equal(codes("ohtar"), "'ohtar");
  });

  it("keep two vowels that are two syllables apart, and a diphthong together", () => {
    assert.equal(codes("Eärendil"), ",e|ar'endIl");
    assert.equal(codes("nairë"), "n'aire");
    assert.equal(codes("oiolossëo"), ",oi|ol'osse|,o");
  });
});

describe("a Quenya text's sounds", () => {
  it("keep the text's punctuation, in IPA and in codes, and give a word the exceptions list the sounds listed for it", () => {
    const exceptions = { tolkien: { ipa: "ˈtɔlkiːn", espeak: "t'olki:n" } };
    assert.equal(
      textAsIpa("Elen síla, Tolkien!", exceptions),
      "ˈɛ.lɛn ˈsiː.la, ˈtɔlkiːn!",
    );
    assert.equal(
      textAsEspeakCodes("Elen síla, Tolkien!", exceptions),
      "[['elen]] [[s'i:la]], [[t'olki:n]]!",
    );
    assert.deepEqual(
      soundsOfText("Elen síla").map((word) => word.stress),
      [1, 1],
    );
  });
});

describe("the languages that have rules of sounds", () => {
  it("are Sindarin, whose codes are the Welsh voice's, and Quenya, whose codes are the Finnish voice's, and a language with none is named, with those that have them", () => {
    const sindarin = soundRulesOf({ key: "sindarin", name: "Sindarin" });
    assert.equal(sindarin, SINDARIN_RULES);
    assert.equal(sindarin.espeakVoice, "cy");
    const quenya = soundRulesOf({ key: "quenya", name: "Quenya" });
    assert.equal(quenya, RULES);
    assert.equal(quenya.espeakVoice, "fi");
    assert.throws(
      () => soundRulesOf({ key: "telerin", name: "Telerin" }),
      /^Error: No rules of sounds are written for Telerin: they are written for sindarin and quenya$/,
    );
  });
});
