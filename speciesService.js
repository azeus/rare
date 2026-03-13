// Import species data
import CriticallyEndangered from './species_data/Critically Endangered.json';
import Endangered from './species_data/Endangered.json';
import Extinct from './species_data/Extinct.json';
import ExtinctWild from './species_data/Extinct in the Wild.json';
import LeastConcern from './species_data/Least Concern.json';
import NearThreatened from './species_data/Near Threatened.json';
import Vulnerable from './species_data/Vulnerable.json';

export const THREAT_LEVELS = [
  { code: 'LC', name: 'LEAST CONCERN', color: '#7A7A7A', data: LeastConcern },
  { code: 'NT', name: 'NEAR THREATENED', color: '#666666', data: NearThreatened },
  { code: 'VU', name: 'VULNERABLE', color: '#525252', data: Vulnerable },
  { code: 'EN', name: 'ENDANGERED', color: '#3D3D3D', data: Endangered },
  { code: 'CR', name: 'CRITICALLY ENDANGERED', color: '#292929', data: CriticallyEndangered },
  { code: 'EW', name: 'EXTINCT IN WILD', color: '#1A1A1A', data: ExtinctWild },
  { code: 'EX', name: 'EXTINCT', color: '#000000', data: Extinct }
];

export const getRandomSpecies = (usedSpecies) => {
  let allSpecies = THREAT_LEVELS.flatMap(level =>
    level.data.result.map(species => ({
      ...species,
      category: level.code
    }))
  );

  allSpecies = allSpecies.filter(s => !usedSpecies.has(s.scientific_name));

  if (allSpecies.length === 0) {
    allSpecies = THREAT_LEVELS.flatMap(level =>
      level.data.result.map(species => ({
        ...species,
        category: level.code
      }))
    );
  }

  return allSpecies[Math.floor(Math.random() * allSpecies.length)];
};

export const generateOptions = (correctCategory) => {
  const correctThreat = THREAT_LEVELS.find(t => t.code === correctCategory);
  const otherThreats = THREAT_LEVELS
    .filter(t => t.code !== correctCategory)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  return [...otherThreats, correctThreat].sort(() => Math.random() - 0.5);
};