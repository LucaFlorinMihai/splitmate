import { formatMoney, parseAmount, plural, splitEqually, sumOf } from './format';

const MEMBERS = ['membru', 'membri', 'de membri'];

test('sumele acceptă virgulă sau punct, cu cel mult doi bani', () => {
    expect(parseAmount('187,50')).toBe(187.5);
    expect(parseAmount(' 1200.5 ')).toBe(1200.5);
    expect(parseAmount('12,345')).toBe(0);
    expect(parseAmount('-5')).toBe(0);
    expect(parseAmount('abc')).toBe(0);
    expect(parseAmount('')).toBe(0);
});

test('părțile adunate dau exact suma', () => {
    [[100, 3], [0.01, 3], [187.35, 4], [999999.99, 7]].forEach(([amount, people]) => {
        const shares = splitEqually(amount, Array.from({ length: people }, (_, index) => index + 1));
        expect(sumOf([...shares.values()], (value) => value)).toBe(amount);
    });
});

test('banul rămas merge la primul participant, ca în API', () => {
    expect([...splitEqually(100, [3, 1, 2])]).toEqual([[1, 33.34], [2, 33.33], [3, 33.33]]);
    expect(splitEqually(100, []).size).toBe(0);
});

test('formatul și pluralul sunt românești', () => {
    expect(formatMoney(2100)).toBe('2.100,00\u00a0lei');
    expect(plural(1, MEMBERS)).toBe('1 membru');
    expect(plural(3, MEMBERS)).toBe('3 membri');
    expect(plural(20, MEMBERS)).toBe('20 de membri');
});
