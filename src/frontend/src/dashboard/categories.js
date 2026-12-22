import {
    Bed, Bus, Coffee, ForkKnife, GasPump, House, Lightning, Receipt, ShoppingCart, Ticket, Wine,
} from '@phosphor-icons/react';

/* Cheltuielile nu au categorie în baza de date. O ghicim din descriere, doar pentru iconițe și rezumat.
   Ordinea contează: prima potrivire câștigă. Cuvintele sunt fără diacritice. */
const RULES = [
    { id: 'mancare', Icon: Coffee, words: ['cafea', 'cafele', 'ceai', 'cofetarie'] },
    { id: 'transport', Icon: GasPump, words: ['benzina', 'motorina', 'combustibil', 'parcare', 'rovinieta'] },
    { id: 'transport', Icon: Bus, words: ['taxi', 'uber', 'bolt', 'tren', 'autobuz', 'metrou', 'stb', 'avion', 'zbor', 'transport'] },
    { id: 'casa', Icon: Lightning, words: ['curent', 'gaze', 'internet', 'digi', 'factura', 'intretinere', 'electric', 'apa calda'] },
    { id: 'casa', Icon: House, words: ['chirie', 'chiria', 'detergent', 'mobila', 'reparat'] },
    { id: 'vacanta', Icon: Bed, words: ['cazare', 'hotel', 'pensiune', 'airbnb', 'cabana'] },
    { id: 'distractie', Icon: Ticket, words: ['bilet', 'film', 'concert', 'teatru', 'muzeu', 'castel', 'festival', 'bowling', 'schi'] },
    { id: 'mancare', Icon: ForkKnife, words: ['cina', 'pranz', 'pizza', 'restaurant', 'burger', 'shaorma', 'sushi', 'gratar', 'mic dejun', 'glovo', 'tazz'] },
    { id: 'mancare', Icon: Wine, words: ['bere', 'beri', 'vin', 'cocktail', 'bar', 'pub'] },
    { id: 'cumparaturi', Icon: ShoppingCart, words: ['cumparaturi', 'lidl', 'kaufland', 'mega', 'carrefour', 'auchan', 'profi', 'penny', 'piata', 'lapte', 'paine', 'apa', 'oua', 'fructe', 'legume'] },
];

export const CATEGORIES = {
    mancare: { title: 'Mâncare și ieșiri', Icon: ForkKnife },
    cumparaturi: { title: 'Cumpărături', Icon: ShoppingCart },
    casa: { title: 'Casă și facturi', Icon: House },
    transport: { title: 'Transport', Icon: Bus },
    vacanta: { title: 'Cazare', Icon: Bed },
    distractie: { title: 'Distracție', Icon: Ticket },
    altele: { title: 'Altele', Icon: Receipt },
};

const plain = (text) => (text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function categoryOf(description) {
    const text = ` ${plain(description).replace(/[^a-z0-9]+/g, ' ')} `;
    // Cuvintele scurte se potrivesc întregi („vin”, nu „vineri”), cele lungi și la început de cuvânt („bilete”).
    const rule = RULES.find(({ words }) => words.some((word) => text.includes(word.length > 4 ? ` ${word}` : ` ${word} `)));
    return rule ? { id: rule.id, Icon: rule.Icon } : { id: 'altele', Icon: Receipt };
}
