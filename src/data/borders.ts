export interface BorderType {
  id: string;
  name: string;
  description: string;
}

export const borderTypes: BorderType[] = [
  { id: 'none', name: 'None', description: 'No frame' },
  { id: 'rule', name: 'Hairline', description: 'A single fine rule' },
  { id: 'double', name: 'Double rule', description: 'Two rules with star corners, as on a mushaf page' },
  { id: 'corners', name: 'Star corners', description: 'Eight-pointed stars at the corners' },
  { id: 'medallion', name: 'Shamsa', description: 'Double rule with star medallions' },
  { id: 'band', name: 'Tile band', description: 'A border of khatam strapwork' },
  { id: 'mihrab', name: 'Mihrab', description: 'Pointed arch with strapwork spandrels' },
  { id: 'lobed', name: 'Lobed arch', description: 'Polylobed arch, as in Andalusian and Maghrebi mosques' },
  { id: 'horseshoe', name: 'Córdoba', description: 'Horseshoe arch with voussoirs inside its alfiz' },
];
