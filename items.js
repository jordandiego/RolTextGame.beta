// items.js
export const allItems = {
  // Pociones
  health_potion: {
    id: "health_potion",
    name: "Health Potion",
    description: "Restores 25 HP.",
    type: "consumable",
    price: 10,
  },
  mana_potion: {
    id: "mana_potion",
    name: "Mana Potion",
    description: "Restores 10 MP.",
    type: "consumable",
    price: 12,
  },

  // Armas
  sword: {
    id: "sword",
    name: "Iron Sword",
    description: "A sturdy blade. +5 ATK",
    slot: "rightHand",
    attack: 5,
    price: 30,
  },
  axe: {
    id: "axe",
    name: "Battle Axe",
    description: "A heavy axe. +8 ATK",
    slot: "rightHand",
    attack: 8,
    price: 50,
  },
  staff: {
    id: "staff",
    name: "Magic Staff",
    description: "A staff imbued with magic. +3 INT, +2 MAG",
    slot: "rightHand",
    intelligence: 3,
    magic: 2,
    price: 45,
  },

  // Armaduras
  armor: {
    id: "armor",
    name: "Leather Armor",
    description: "Simple armor. +3 DEF",
    slot: "armor",
    defense: 3,
    price: 40,
  },
  chainmail: {
    id: "chainmail",
    name: "Chainmail Armor",
    description: "Strong armor. +6 DEF",
    slot: "armor",
    defense: 6,
    price: 80,
  },
  robe: {
    id: "robe",
    name: "Mage Robe",
    description: "Enchanted robe. +2 INT, +1 DEF",
    slot: "armor",
    intelligence: 2,
    defense: 1,
    price: 35,
  },

  // Accesorios
  ring_strength: {
    id: "ring_strength",
    name: "Ring of Strength",
    description: "Increases physical power. +2 STR",
    slot: "accessory",
    strength: 2,
    price: 60,
  },
  ring_agility: {
    id: "ring_agility",
    name: "Ring of Agility",
    description: "Enhances movement. +2 AGI",
    slot: "accessory",
    agility: 2,
    price: 60,
  },
  ring_intelligence: {
    id: "ring_intelligence",
    name: "Ring of Intelligence",
    description: "Boosts magical power. +2 INT",
    slot: "accessory",
    intelligence: 2,
    price: 60,
  },
};

// Inventario de la tienda
export const shopInventory = [
  "health_potion", 
  "mana_potion", 
  "sword", 
  "armor",
  "staff",
  "robe",
  "ring_strength",
  "ring_agility",
  "ring_intelligence"
];