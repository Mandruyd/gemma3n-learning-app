// Define types for reference data
export interface Conjugation {
  pronoun: string; // e.g., Io, Tu, Lui/Lei/Lei, Noi, Voi, Loro
  englishPronoun: string; // e.g., I, You (inf.), He/She/It
  form: string;    // e.g., sono, sei, è, siamo, siete, sono
}

export interface VerbExample {
  verb: string;         // e.g., essere
  english: string;      // e.g., to be
  tense: string;        // e.g., Present Indicative
  conjugations: Conjugation[];
}

export interface ReferenceTopicData {
  slug: string;
  title: string;
  examples: VerbExample[]; // Initially just for verbs, can expand later
}

// Define the actual data
const verbData: ReferenceTopicData = {
  slug: "verb-conjugations",
  title: "Verb Conjugations",
  examples: [
    {
      verb: "Essere",
      english: "to be",
      tense: "Present Indicative",
      conjugations: [
        { pronoun: "Io", englishPronoun: "I", form: "sono" },
        { pronoun: "Tu", englishPronoun: "You (inf.)", form: "sei" },
        { pronoun: "Lui/Lei/Lei", englishPronoun: "He/She/You (form.)", form: "è" },
        { pronoun: "Noi", englishPronoun: "We", form: "siamo" },
        { pronoun: "Voi", englishPronoun: "You (pl.)", form: "siete" },
        { pronoun: "Loro", englishPronoun: "They", form: "sono" },
      ],
    },
    {
      verb: "Avere",
      english: "to have",
      tense: "Present Indicative",
      conjugations: [
        { pronoun: "Io", englishPronoun: "I", form: "ho" },
        { pronoun: "Tu", englishPronoun: "You (inf.)", form: "hai" },
        { pronoun: "Lui/Lei/Lei", englishPronoun: "He/She/You (form.)", form: "ha" },
        { pronoun: "Noi", englishPronoun: "We", form: "abbiamo" },
        { pronoun: "Voi", englishPronoun: "You (pl.)", form: "avete" },
        { pronoun: "Loro", englishPronoun: "They", form: "hanno" },
      ],
    },
    {
      verb: "Parlare",
      english: "to speak",
      tense: "Present Indicative (-are verb)",
      conjugations: [
        { pronoun: "Io", englishPronoun: "I", form: "parlo" },
        { pronoun: "Tu", englishPronoun: "You (inf.)", form: "parli" },
        { pronoun: "Lui/Lei/Lei", englishPronoun: "He/She/You (form.)", form: "parla" },
        { pronoun: "Noi", englishPronoun: "We", form: "parliamo" },
        { pronoun: "Voi", englishPronoun: "You (pl.)", form: "parlate" },
        { pronoun: "Loro", englishPronoun: "They", form: "parlano" },
      ],
    },
    // Add more verbs here (e.g., regular -ere, -ire, common irregulars)
  ],
};

// Combine all reference data (can add phrases, grammar later)
const allReferenceData: ReferenceTopicData[] = [verbData]; // Add other topics as needed

// Function to get data for a specific topic slug
export const getReferenceTopicData = (slug: string): ReferenceTopicData | undefined => {
  return allReferenceData.find(topic => topic.slug === slug);
}; 