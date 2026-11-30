export const LIFE_STAGE_RANGES = {
    lion:     { juvenileUntil: 3,  adultUntil: 13 },
    elephant: { juvenileUntil: 10, adultUntil: 50 },
    zebra:    { juvenileUntil: 3,  adultUntil: 20 },
    monkey:   { juvenileUntil: 3,  adultUntil: 20 },
    orca:     { juvenileUntil: 10, adultUntil: 35 },
    dolphin:  { juvenileUntil: 6,  adultUntil: 30 }
};

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;

export class AgeError extends Error {
    constructor(message) {
        super(message);
        this.name = "AgeError";
    }
}

export const parseBirthDate = (value, today = new Date()) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new AgeError("Birth date must be in YYYY-MM-DD format.");
    }
    const [y, m, d] = value.split("-").map(Number);
    const date = new Date(y, m - 1, d);

    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
        throw new AgeError("Birth date is not a real calendar date.");
    }
    if (date > today) throw new AgeError("Birth date cannot be in the future.");
    if (y < 1900) throw new AgeError("Birth date is too far in the past.");
    return date;
};

export const calculateAge = (birthDate, today = new Date()) => {
    const birth = parseBirthDate(birthDate, today);
    return Number(((today - birth) / MS_PER_YEAR).toFixed(2));
};

export const getLifeStage = (species, birthDate, today = new Date()) => {
    if (!birthDate) return null;

    const years = calculateAge(birthDate, today);
    const range = LIFE_STAGE_RANGES[String(species).trim().toLowerCase()];
    if (!range) return { years, stage: "Unknown" };

    let stage = "Senior";
    if (years < range.juvenileUntil) stage = "Juvenile";
    else if (years < range.adultUntil) stage = "Adult";
    return { years, stage };
};