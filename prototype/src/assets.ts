import * as THREE from 'three';

// Géométries et matériaux partagés : une seule instance pour tous les objets du même type.
// C'est important pour les performances sur mobile.

export const geo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.IcosahedronGeometry(1, 1),
  coin: new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16),
  cone: new THREE.ConeGeometry(1, 1, 6),
  roof: new THREE.ConeGeometry(1, 1, 4),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 6),
  rock: new THREE.DodecahedronGeometry(1, 0),
  shard: new THREE.BoxGeometry(0.3, 0.3, 0.04),
  plane: new THREE.PlaneGeometry(1, 1),
};

const std = (params: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial({ flatShading: true, ...params });

export const mats = {
  terrain: std({ color: '#c9b48f', roughness: 1 }),
  track: std({ color: '#efe6d4', roughness: 0.9 }),
  trackLine: std({ color: '#d6c7aa', roughness: 1 }),
  water: std({ color: '#3fa7d6', roughness: 0.15, transparent: true, opacity: 0.9 }),
  lava: std({ color: '#ff6a1f', emissive: '#ff3300', emissiveIntensity: 1.2 }),
  pillar: std({ color: '#7d6b5d', roughness: 0.9 }),
  barrier: std({ color: '#e04848', roughness: 0.6 }),
  glass: std({ color: '#bfe8ff', roughness: 0.05, transparent: true, opacity: 0.45 }),
  glassShard: std({ color: '#d9f2ff', roughness: 0.05, transparent: true, opacity: 0.8 }),
  electric: std({ color: '#fff2a0', emissive: '#ffd400', emissiveIntensity: 2 }),
  post: std({ color: '#4a4a52', roughness: 0.5, metalness: 0.6 }),
  coin: std({ color: '#ffc93c', emissive: '#7a5200', emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.3 }),
  trunk: std({ color: '#7a5233' }),
  leaves: std({ color: '#5f9e4a' }),
  rock: std({ color: '#9c968d' }),
  house: std({ color: '#f3ece0' }),
  roof: std({ color: '#c8553d' }),
  abyss: new THREE.MeshBasicMaterial({ color: '#3a3340' }),
};
