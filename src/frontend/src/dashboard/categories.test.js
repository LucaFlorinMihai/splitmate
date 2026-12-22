import { categoryOf } from './categories';

test.each([
    ['Benzină până la Sinaia', 'transport'],
    ['Bilete la castel', 'distractie'],
    ['Cină la Caru cu Bere', 'mancare'],
    ['Vin', 'mancare'],
    ['Cafele la benzinărie', 'mancare'],
    ['Cumpărături de vineri', 'cumparaturi'],
    ['Factura de curent', 'casa'],
    ['Cadou pentru Barbu', 'altele'],
    ['', 'altele'],
    [null, 'altele'],
])('„%s” intră la %s', (description, id) => {
    expect(categoryOf(description).id).toBe(id);
});
