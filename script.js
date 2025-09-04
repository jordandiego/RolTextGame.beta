// script.js
import { allItems, shopInventory } from "./items.js";
import { enemyData } from "./enemies.js";
import { worldMap } from "./locations.js";

// =========================
// Estado inicial del juego
// =========================
const initialGameState = {
  player: {
    level: 1,
    hp: 100,
    maxHp: 100,
    mp: 30,
    maxMp: 30,
    strength: 10,
    agility: 8,
    intelligence: 7,
    attack: 10,
    defense: 4,
    magic: 7,
    gold: 50,
    experience: 0,
    nextLevelXp: 100,
    statPoints: 0,
    healthPotions: 3,
    manaPotions: 2,
  },
  currentLocationId: "town",
  currentEnemy: null,
  isInCombat: false,
  inventory: [],
  equipment: {
    rightHand: null,
    armor: null,
    accessory: null
  },
  shop: { isOpen: false, mode: null },
  messages: [],
  timeOfDay: "day",
};

// =========================
// Estado dinámico
// =========================
let gameState = JSON.parse(JSON.stringify(initialGameState));
let isProcessingTurn = false;

// =========================
// Helpers
// =========================
function calculateTotalStats(player, equipment) {
  const newStats = { ...player };
  
  // Bonos base de atributos
  newStats.attack = player.strength;
  newStats.defense = Math.floor(player.agility / 2);
  newStats.magic = player.intelligence;
  newStats.maxHp = 80 + (player.strength * 2); // 80 base + 2 por punto de fuerza
  newStats.maxMp = 20 + (player.intelligence * 2); // 20 base + 2 por punto de inteligencia
  
  // Aplicar equipo
  for (const slot in equipment) {
    const item = equipment[slot];
    if (item) {
      newStats.attack += item.attack || 0;
      newStats.defense += item.defense || 0;
      newStats.magic += item.magic || 0;
      newStats.strength += item.strength || 0;
      newStats.agility += item.agility || 0;
      newStats.intelligence += item.intelligence || 0;
    }
  }
  
  // Asegurar que HP/MP no excedan los máximos
  newStats.hp = Math.min(newStats.hp, newStats.maxHp);
  newStats.mp = Math.min(newStats.mp, newStats.maxMp);
  
  return newStats;
}

function calculateMagicAttack(stats) {
  return stats.magic * 1.5;
}

function addMessage(text, type = "narrative") {
  const story = document.getElementById("story");
  if (!story) {
    console.error("ERROR: No se encontró el elemento #story");
    return;
  }
  
  const p = document.createElement("p");
  p.textContent = text;
  
  p.className = "";
  if (type === "combat") p.classList.add("msg-combat");
  else if (type === "loot") p.classList.add("msg-loot");
  else if (type === "stat") p.classList.add("msg-stat");
  else if (type === "shop") p.classList.add("msg-shop");
  else if (type === "system") p.classList.add("msg-system");
  else p.classList.add("msg-narrative");

  story.appendChild(p);
  story.scrollTop = story.scrollHeight;
}


// =========================
// Sistema de Distribución de Stats
// =========================
function setupStatButtons() {
  // Configurar botones de stats
  document.querySelectorAll('.plus-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const stat = e.target.getAttribute('data-stat');
      increaseStat(stat);
    });
  });
}

function updateStatButtons() {
  const stats = calculateTotalStats(gameState.player, gameState.equipment);
  const plusButtons = document.querySelectorAll('.plus-btn');
  const statPoints = document.getElementById('stat-points');
  
  // Actualizar contador de puntos
  if (statPoints) {
    statPoints.textContent = stats.statPoints;
    
    // Animación cuando hay puntos disponibles
    if (stats.statPoints > 0) {
      statPoints.classList.add('has-points');
      statPoints.style.color = '#4caf50';
      statPoints.style.fontWeight = 'bold';
    } else {
      statPoints.classList.remove('has-points');
      statPoints.style.color = '#eee';
      statPoints.style.fontWeight = 'normal';
    }
  }
  
  // Habilitar/deshabilitar botones
  plusButtons.forEach(btn => {
    btn.disabled = stats.statPoints === 0;
    
    // Animación para botones cuando hay puntos
    if (stats.statPoints > 0) {
      btn.classList.add('has-points');
    } else {
      btn.classList.remove('has-points');
    }
  });
}

function increaseStat(stat) {
  if (gameState.player.statPoints > 0) {
    gameState.player.statPoints--;
    gameState.player[stat]++;
    
    // Recalcular stats derivados
    const stats = calculateTotalStats(gameState.player, gameState.equipment);
    gameState.player.maxHp = stats.maxHp;
    gameState.player.maxMp = stats.maxMp;
    
    // Mensaje de feedback
    const statNames = {
      strength: 'Strength',
      agility: 'Agility', 
      intelligence: 'Intelligence'
    };
    
    addMessage(`Increased ${statNames[stat]} to ${gameState.player[stat]}!`, "stat");
    
    // Actualizar UI
    updateStatButtons();
    updateUI();
    
    // Efecto de sonido (opcional)
    playStatUpSound();
  }
}

function playStatUpSound() {
  // Puedes añadir un efecto de sonido aquí más adelante
  console.log("Stat increased!");
}

function levelUp() {
  gameState.player.level++;
  gameState.player.experience = 0;
  gameState.player.nextLevelXp = Math.floor(gameState.player.nextLevelXp * 1.5);
  gameState.player.statPoints += 5;
  
  // Aumentar stats base al subir de nivel
  gameState.player.maxHp += 10;
  gameState.player.maxMp += 5;
  gameState.player.hp = gameState.player.maxHp;
  gameState.player.mp = gameState.player.maxMp;
  
  addMessage("LEVEL UP! Gained 5 stat points!", "stat");
  addMessage(`Reached level ${gameState.player.level}!`, "stat");
  addMessage("Max HP and MP increased!", "stat");
   addMessage("Use the + buttons to distribute your stat points!", "system");
   // Actualizar botones de stats
  updateStatButtons();
}

// =========================
// Actualización UI
// =========================
function updateUI() {
  const stats = calculateTotalStats(gameState.player, gameState.equipment);
  
  // Actualizar barras
  const hpPercentage = (stats.hp / stats.maxHp) * 100;
  const hpBar = document.getElementById("hp-bar");
  const hpText = document.getElementById("hp-text");
  if (hpBar && hpText) {
    hpBar.style.width = `${hpPercentage}%`;
    hpText.textContent = `${stats.hp}/${stats.maxHp}`;
  }
  
  const mpPercentage = (stats.mp / stats.maxMp) * 100;
  const mpBar = document.getElementById("mp-bar");
  const mpText = document.getElementById("mp-text");
  if (mpBar && mpText) {
    mpBar.style.width = `${mpPercentage}%`;
    mpText.textContent = `${stats.mp}/${stats.maxMp}`;
  }

  const xpPercentage = (stats.experience / stats.nextLevelXp) * 100;
  const xpBar = document.getElementById("xp-bar");
  const xpText = document.getElementById("xp-text");
  if (xpBar && xpText) {
    xpBar.style.width = `${xpPercentage}%`;
    xpText.textContent = `${stats.experience}/${stats.nextLevelXp}`;
  }
  
  // Actualizar stats básicos
  const goldEl = document.getElementById("gold");
  const levelEl = document.getElementById("level");
  const strengthEl = document.getElementById("strength");
  const agilityEl = document.getElementById("agility");
  const intelligenceEl = document.getElementById("intelligence");
  const statPointsEl = document.getElementById("stat-points");
  const locationNameEl = document.getElementById("location-name");
  
  if (goldEl) goldEl.textContent = stats.gold;
  if (levelEl) levelEl.textContent = stats.level;
  if (strengthEl) strengthEl.textContent = stats.strength;
  if (agilityEl) agilityEl.textContent = stats.agility;
  if (intelligenceEl) intelligenceEl.textContent = stats.intelligence;
  if (statPointsEl) statPointsEl.textContent = stats.statPoints;
  if (locationNameEl) locationNameEl.textContent = worldMap[gameState.currentLocationId].name;

  // Actualizar stats básicos
  document.getElementById("gold").textContent = stats.gold;
  document.getElementById("level").textContent = stats.level;
  document.getElementById("strength").textContent = stats.strength;
  document.getElementById("agility").textContent = stats.agility;
  document.getElementById("intelligence").textContent = stats.intelligence;
  document.getElementById("stat-points").textContent = stats.statPoints;
  
  // ... (resto del código existente) ...
  
  // Actualizar botones de stats
  updateStatButtons();
  // Enemigo
  const enemyPanel = document.getElementById("enemy-panel");
  const enemyName = document.getElementById("enemy-name");
  const enemyHp = document.getElementById("enemy-hp");
  
  if (gameState.currentEnemy) {
    if (enemyPanel) enemyPanel.classList.remove("hidden");
    if (enemyName) enemyName.textContent = gameState.currentEnemy.type;
    if (enemyHp) enemyHp.textContent = `${gameState.currentEnemy.hp}/${gameState.currentEnemy.maxHp}`;
  } else {
    if (enemyPanel) enemyPanel.classList.add("hidden");
  }
}

function updateStatsModal() {
  const stats = calculateTotalStats(gameState.player, gameState.equipment);
  
  const modalLevel = document.getElementById("modalLevel");
  const modalStatPoints = document.getElementById("modalStatPoints");
  const modalStrength = document.getElementById("modalStrength");
  const modalAgility = document.getElementById("modalAgility");
  const modalIntelligence = document.getElementById("modalIntelligence");
  
  if (modalLevel) modalLevel.textContent = stats.level;
  if (modalStatPoints) modalStatPoints.textContent = stats.statPoints;
  if (modalStrength) modalStrength.textContent = stats.strength;
  if (modalAgility) modalAgility.textContent = stats.agility;
  if (modalIntelligence) modalIntelligence.textContent = stats.intelligence;
  
  // Bonos de atributos
  const strBonus = document.getElementById("strBonus");
  const strHpBonus = document.getElementById("strHpBonus");
  const agiDefBonus = document.getElementById("agiDefBonus");
  const intMpBonus = document.getElementById("intMpBonus");
  const intMagicBonus = document.getElementById("intMagicBonus");
  
  if (strBonus) strBonus.textContent = stats.strength;
  if (strHpBonus) strHpBonus.textContent = stats.strength * 2;
  if (agiDefBonus) agiDefBonus.textContent = Math.floor(stats.agility / 2);
  if (intMpBonus) intMpBonus.textContent = stats.intelligence * 2;
  if (intMagicBonus) intMagicBonus.textContent = stats.intelligence;
  
  // Habilitar/deshabilitar botones de stats
  const addStrBtn = document.getElementById("addStrBtn");
  const addAgiBtn = document.getElementById("addAgiBtn");
  const addIntBtn = document.getElementById("addIntBtn");
  
  if (addStrBtn) addStrBtn.disabled = stats.statPoints === 0;
  if (addAgiBtn) addAgiBtn.disabled = stats.statPoints === 0;
  if (addIntBtn) addIntBtn.disabled = stats.statPoints === 0;
}

function updateInventoryModal() {
  const inventoryList = document.getElementById("inventoryList");
  if (!inventoryList) return;
  
  inventoryList.innerHTML = "";
  
  gameState.inventory.forEach((item, index) => {
    const li = document.createElement("li");
    li.textContent = item.name;
    
    const btn = document.createElement("button");
    btn.textContent = item.type === "consumable" ? "Use" : "Equip";
    btn.classList.add("btn", "equip-btn");
    btn.onclick = () => useItem(index, item);
    li.appendChild(btn);
    
    inventoryList.appendChild(li);
  });
  
  // Actualizar equipo
  const equipRightHand = document.getElementById("equip-rightHand");
  const equipArmor = document.getElementById("equip-armor");
  const equipAccessory = document.getElementById("equip-accessory");
  const inventoryGold = document.getElementById("inventoryGold");
  
  if (equipRightHand) equipRightHand.textContent = gameState.equipment.rightHand ? gameState.equipment.rightHand.name : "Empty";
  if (equipArmor) equipArmor.textContent = gameState.equipment.armor ? gameState.equipment.armor.name : "Empty";
  if (equipAccessory) equipAccessory.textContent = gameState.equipment.accessory ? gameState.equipment.accessory.name : "Empty";
  if (inventoryGold) inventoryGold.textContent = gameState.player.gold;
}

function useItem(index, item) {
  if (item.type === "consumable") {
    if (item.id === "health_potion") {
      gameState.player.hp = Math.min(gameState.player.hp + 25, gameState.player.maxHp);
      addMessage("Used Health Potion! Restored 25 HP.", "stat");
      gameState.inventory.splice(index, 1);
    } else if (item.id === "mana_potion") {
      gameState.player.mp = Math.min(gameState.player.mp + 10, gameState.player.maxMp);
      addMessage("Used Mana Potion! Restored 10 MP.", "stat");
      gameState.inventory.splice(index, 1);
    }
  } else if (item.slot) {
    // Equipar item
    const oldItem = gameState.equipment[item.slot];
    if (oldItem) {
      gameState.inventory.push(oldItem);
    }
    gameState.equipment[item.slot] = item;
    gameState.inventory.splice(index, 1);
    addMessage(`Equipped ${item.name}!`, "stat");
  }
  
  updateInventoryModal();
  updateUI();
}

// =========================
// Lógica principal
// =========================
function handleMove(direction) {
  if (gameState.isInCombat) {
    addMessage("You can't move during combat!", "system");
    return;
  }
  
  const currentLocation = worldMap[gameState.currentLocationId];
  const nextLocationId = currentLocation.exits[direction];
  
  if (nextLocationId && worldMap[nextLocationId]) {
    gameState.currentLocationId = nextLocationId;
    gameState.currentEnemy = null;
    
    const directionMessages = {
      north: "You head north...",
      south: "You travel south...", 
      east: "You venture east...",
      west: "You move west...",
      up: "You climb upward...",
      down: "You descend downward...",
      enter: "You enter...",
      out: "You exit..."
    };
    
    addMessage(directionMessages[direction] || `You move ${direction}...`, "narrative");
    addMessage(worldMap[nextLocationId].description, "narrative");
    
    // Posible encuentro con enemigos
    const newLoc = worldMap[nextLocationId];
    if (newLoc.enemies && Math.random() < 0.4) {
      const enemyType = newLoc.enemies[Math.floor(Math.random() * newLoc.enemies.length)];
      startCombat(enemyType);
    }
  } else {
    const blockedMessages = {
      north: "You cannot go north from here.",
      south: "The path south is blocked.",
      east: "You cannot travel east.",
      west: "The way west is impassable.",
      up: "There's no way up from here.",
      down: "You cannot go down here.",
      enter: "There's nothing to enter here.",
      out: "You're not inside anything to exit."
    };
    
    addMessage(blockedMessages[direction] || "You can't go that way.", "system");
  }
  
  updateUI();
}

function startCombat(enemyType) {
  const baseEnemy = enemyData[enemyType];
  if (!baseEnemy) return;
  
  const newEnemy = { ...baseEnemy };
  gameState.currentEnemy = newEnemy;
  gameState.isInCombat = true;
  
  addMessage(`A wild ${newEnemy.type} appears! Prepare for battle!`, "combat");
  
  // Cambiar a menú de combate
  toggleCombatNavigationMenus(true);
  
  updateUI();
}

function endCombat(victory) {
  if (victory) {
    const enemy = gameState.currentEnemy;
    addMessage(`You defeated the ${enemy.type}! Victory is yours!`, "combat");
    gameState.player.experience += enemy.experience;
    gameState.player.gold += enemy.gold;
    addMessage(`Gained ${enemy.experience} XP and ${enemy.gold} gold!`, "loot");

    // Posible drop
    if (enemy.drops && enemy.drops.length > 0 && Math.random() < 0.3) {
      const dropId = enemy.drops[Math.floor(Math.random() * enemy.drops.length)];
      const item = allItems[dropId];
      if (item) {
        gameState.inventory.push(item);
        addMessage(`The ${enemy.type} dropped a ${item.name}!`, "loot");
      }
    }

    // Subida de nivel
    if (gameState.player.experience >= gameState.player.nextLevelXp) {
      levelUp();
    }

    gameState.isInCombat = false;
    gameState.currentEnemy = null;
    
    // Volver a menú de navegación
    toggleCombatNavigationMenus(false);
  } else {
    addMessage("You have been defeated. The world fades to black...", "system");
    addMessage("GAME OVER", "system");
    // Aquí podrías añadir lógica de respawn o game over
  }
  
  isProcessingTurn = false;
  updateUI();
}

function playerTurn(damage, cost = 0, isMagic = false) {
  if (!gameState.isInCombat || !gameState.currentEnemy || isProcessingTurn) return;
  
  isProcessingTurn = true;
  gameState.currentEnemy.hp -= damage;
  if (cost > 0) gameState.player.mp -= cost;
  
  const attackType = isMagic ? "magic spell" : "attack";
  addMessage(`You hit the ${gameState.currentEnemy.type} with a ${attackType} for ${damage} damage!`, "combat");
  
  if (gameState.currentEnemy.hp <= 0) {
    endCombat(true);
    return;
  }
  
  setTimeout(() => {
    const enemyAttack = gameState.currentEnemy.magicAttack && Math.random() < 0.3 ? 
      gameState.currentEnemy.magicAttack : gameState.currentEnemy.attack;
    
    const finalDamage = Math.max(1, enemyAttack - gameState.player.defense);
    gameState.player.hp -= finalDamage;
    
    const attackDesc = enemyAttack === gameState.currentEnemy.magicAttack ? 
      "magic attack" : "physical attack";
    
    addMessage(`The ${gameState.currentEnemy.type} hits you with a ${attackDesc} for ${finalDamage} damage!`, "combat");
    
    if (gameState.player.hp <= 0) {
      endCombat(false);
      return;
    }
    
    isProcessingTurn = false;
    updateUI();
  }, 800);
  
  updateUI();
}

// =========================
// Modales
// =========================
function openInventory() {
  const modal = document.getElementById("inventoryModal");
  if (modal) modal.classList.remove("hidden");
  updateInventoryModal();
}

function closeInventory() {
  const modal = document.getElementById("inventoryModal");
  if (modal) modal.classList.add("hidden");
}

function openStats() {
  const modal = document.getElementById("statsModal");
  if (modal) modal.classList.remove("hidden");
  updateStatsModal();
}

function closeStats() {
  const modal = document.getElementById("statsModal");
  if (modal) modal.classList.add("hidden");
}

function openShop() {
  const modal = document.getElementById("shopModal");
  if (modal) modal.classList.remove("hidden");
  renderShop();
}

function closeShop() {
  const modal = document.getElementById("shopModal");
  if (modal) modal.classList.add("hidden");
}

function renderShop() {
  const buyList = document.getElementById("shopBuyList");
  const sellList = document.getElementById("shopSellList");
  const goldEl = document.getElementById("shopGold");

  if (!buyList || !sellList || !goldEl) return;

  buyList.innerHTML = "";
  sellList.innerHTML = "";
  goldEl.textContent = gameState.player.gold;

  // Comprar
  shopInventory.forEach((id) => {
    const item = allItems[id];
    const li = document.createElement("li");
    li.textContent = `${item.name} - ${item.price}g`;
    const btn = document.createElement("button");
    btn.textContent = "Buy";
    btn.classList.add("btn");
    btn.onclick = () => buyItem(item);
    li.appendChild(btn);
    buyList.appendChild(li);
  });

  // Vender
  gameState.inventory.forEach((item, idx) => {
    if (!item.price) return;
    const li = document.createElement("li");
    const sellPrice = Math.floor(item.price / 2);
    li.textContent = `${item.name} - ${sellPrice}g`;
    const btn = document.createElement("button");
    btn.textContent = "Sell";
    btn.classList.add("btn");
    btn.onclick = () => sellItem(idx, item, sellPrice);
    li.appendChild(btn);
    sellList.appendChild(li);
  });
}

function buyItem(item) {
  if (gameState.player.gold < item.price) {
    addMessage("Not enough gold for that purchase!", "system");
    return;
  }
  
  gameState.player.gold -= item.price;
  gameState.inventory.push(item);
  addMessage(`You bought ${item.name} for ${item.price}g.`, "shop");

  renderShop();
  updateUI();
}

function sellItem(index, item, price) {
  gameState.player.gold += price;
  gameState.inventory.splice(index, 1);
  addMessage(`You sold ${item.name} for ${price}g.`, "shop");
  renderShop();
  updateUI();
}

// =========================
// Sistema de Menús Colapsables
// =========================
function setupCollapsibleMenus() {
  // Configurar click en headers colapsables
  document.querySelectorAll('.collapsible-header').forEach(header => {
    header.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = e.target.getAttribute('data-target');
      const content = document.getElementById(targetId);
      
      if (content) {
        const isCollapsed = content.classList.contains('collapsed');
        
        // Remover todas las clases collapsed primero
        if (isCollapsed) {
          content.classList.remove('collapsed');
          e.target.classList.remove('collapsed');
          // Forzar display block cuando se expande
          content.style.display = 'block';
        } else {
          content.classList.add('collapsed');
          e.target.classList.add('collapsed');
          // Ocultar completamente cuando se colapsa
          setTimeout(() => {
            if (content.classList.contains('collapsed')) {
              content.style.display = 'none';
            }
          }, 300);
        }
      }
    });
  });

  // Colapsar algunos menús por defecto
  setTimeout(() => {
    const statsContent = document.getElementById('stats-content');
    const quickActionsContent = document.getElementById('quickactions-content');
    const statsHeader = document.querySelector('[data-target="stats-content"]');
    const quickActionsHeader = document.querySelector('[data-target="quickactions-content"]');
    
    if (statsContent && statsHeader) {
      statsContent.classList.add('collapsed');
      statsHeader.classList.add('collapsed');
      statsContent.style.display = 'none'; // Asegurar que esté oculto
    }
    
    if (quickActionsContent && quickActionsHeader) {
      quickActionsContent.classList.add('collapsed');
      quickActionsHeader.classList.add('collapsed');
      quickActionsContent.style.display = 'none'; // Asegurar que esté oculto
    }
  }, 100);
}

function toggleCombatNavigationMenus(isCombat) {
  const combatMenu = document.getElementById('combat-menu');
  const navigationMenu = document.getElementById('navigation-menu');
  const combatContent = document.getElementById('combat-content');
  const navigationContent = document.getElementById('navigation-content');
  const combatHeader = document.querySelector('[data-target="combat-content"]');
  const navigationHeader = document.querySelector('[data-target="navigation-content"]');
  
  if (!combatMenu || !navigationMenu) return;
  
  if (isCombat) {
    combatMenu.classList.remove('hidden');
    navigationMenu.classList.add('hidden');
    
    // Expandir menú de combate automáticamente
    if (combatContent) {
      combatContent.classList.remove('collapsed');
      combatContent.style.display = 'block';
    }
    if (combatHeader) combatHeader.classList.remove('collapsed');
  } else {
    combatMenu.classList.add('hidden');
    navigationMenu.classList.remove('hidden');
    
    // Expandir menú de navegación automáticamente
    if (navigationContent) {
      navigationContent.classList.remove('collapsed');
      navigationContent.style.display = 'block';
    }
    if (navigationHeader) navigationHeader.classList.remove('collapsed');
    
    // Asegurar que stats y quick actions estén colapsados
    const statsContent = document.getElementById('stats-content');
    const quickActionsContent = document.getElementById('quickactions-content');
    const statsHeader = document.querySelector('[data-target="stats-content"]');
    const quickActionsHeader = document.querySelector('[data-target="quickactions-content"]');
    
    if (statsContent && statsHeader) {
      statsContent.classList.add('collapsed');
      statsHeader.classList.add('collapsed');
      statsContent.style.display = 'none';
    }
    
    if (quickActionsContent && quickActionsHeader) {
      quickActionsContent.classList.add('collapsed');
      quickActionsHeader.classList.add('collapsed');
      quickActionsContent.style.display = 'none';
    }
  }
}

// =========================
// Configuración de Event Listeners
// =========================
function setupEventListeners() {
  // Botones de acción
  const attackBtn = document.getElementById("attackBtn");
  const magicBtn = document.getElementById("magicBtn");
  const itemBtn = document.getElementById("itemBtn");
  const fleeBtn = document.getElementById("fleeBtn");
  
  if (attackBtn) attackBtn.addEventListener("click", () => {
    if (!gameState.currentEnemy) {
      addMessage("There's no enemy to attack!", "system");
      return;
    }
    const stats = calculateTotalStats(gameState.player, gameState.equipment);
    const dmg = Math.max(1, stats.attack - gameState.currentEnemy.defense);
    playerTurn(dmg);
  });

  if (magicBtn) magicBtn.addEventListener("click", () => {
    if (!gameState.currentEnemy) {
      addMessage("No enemy in sight to use magic on.", "system");
      return;
    }
    const stats = calculateTotalStats(gameState.player, gameState.equipment);
    if (stats.mp < 10) {
      addMessage("Not enough mana to cast a spell.", "system");
      return;
    }
    
    addMessage("You summon magical energy and cast a powerful spell!", "combat");
    const dmg = calculateMagicAttack(stats);
    playerTurn(dmg, 10, true);
  });

  if (itemBtn) itemBtn.addEventListener("click", () => {
    if (gameState.player.healthPotions > 0 || gameState.player.manaPotions > 0) {
      addMessage("Open your inventory to use items.", "system");
      openInventory();
    } else {
      addMessage("You don't have any usable items.", "system");
    }
  });

  if (fleeBtn) fleeBtn.addEventListener("click", () => {
    if (!gameState.currentEnemy) {
      addMessage("There's nothing to flee from!", "system");
      return;
    }
    
    if (Math.random() < 0.6) {
      addMessage("You successfully fled from battle!", "combat");
      gameState.isInCombat = false;
      gameState.currentEnemy = null;
      toggleCombatNavigationMenus(false);
    } else {
      addMessage("You failed to escape!", "combat");
      // El enemigo ataca cuando fallas en huir
      setTimeout(() => {
        const enemyAttack = Math.max(1, gameState.currentEnemy.attack - gameState.player.defense);
        gameState.player.hp -= enemyAttack;
        addMessage(`The ${gameState.currentEnemy.type} hits you for ${enemyAttack} damage as you try to flee!`, "combat");
        
        if (gameState.player.hp <= 0) {
          endCombat(false);
        } else {
          updateUI();
        }
      }, 800);
    }
    updateUI();
  });

  // Botones de UI
  const inventoryBtn = document.getElementById("inventoryBtn");
  const statsBtn = document.getElementById("statsBtn");
  const restBtn = document.getElementById("restBtn");
  const shopBtn = document.getElementById("shopBtn");
  
  if (inventoryBtn) inventoryBtn.addEventListener("click", openInventory);
  if (statsBtn) statsBtn.addEventListener("click", openStats);
  if (restBtn) restBtn.addEventListener("click", () => {
    const loc = worldMap[gameState.currentLocationId];
    if (loc.canRest) {
      gameState.player.hp = gameState.player.maxHp;
      gameState.player.mp = gameState.player.maxMp;
      addMessage("You rest and feel your wounds healing. HP and MP restored!", "system");
    } else {
      addMessage("This is not a safe place to rest. Find a town or sanctuary.", "system");
    }
    updateUI();
  });

  if (shopBtn) shopBtn.addEventListener("click", () => {
    const loc = worldMap[gameState.currentLocationId];
    if (loc.id === "shop") {
      addMessage("Shopkeeper: 'Welcome traveler! What can I get for you today?'", "shop");
      openShop();
    } else {
      addMessage("You need to be at the shop to buy or sell items.", "system");
    }
  });

  // Botones de dirección
  document.querySelectorAll(".direction-buttons .btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const direction = e.target.getAttribute("data-direction");
      handleMove(direction);
    });
  });

  // Botones de cierre de modales
  const closeInventoryBtn = document.getElementById("closeInventoryBtn");
  const closeStatsBtn = document.getElementById("closeStatsBtn");
  const closeShopBtn = document.getElementById("closeShopBtn");
  
  if (closeInventoryBtn) closeInventoryBtn.addEventListener("click", closeInventory);
  if (closeStatsBtn) closeStatsBtn.addEventListener("click", closeStats);
  if (closeShopBtn) closeShopBtn.addEventListener("click", closeShop);

  // Botones de stats
  const addStrBtn = document.getElementById("addStrBtn");
  const addAgiBtn = document.getElementById("addAgiBtn");
  const addIntBtn = document.getElementById("addIntBtn");
  
  if (addStrBtn) addStrBtn.addEventListener("click", () => increaseStat("strength"));
  if (addAgiBtn) addAgiBtn.addEventListener("click", () => increaseStat("agility"));
  if (addIntBtn) addIntBtn.addEventListener("click", () => increaseStat("intelligence"));
}

// =========================
// Iniciar juego
// =========================
function startGame() {
  gameState = JSON.parse(JSON.stringify(initialGameState));
  
  // Mensajes iniciales
  addMessage("Welcome to Pixel Quest Echoes!", "narrative");
  addMessage("You awaken in the town square, ready to begin your adventure.", "narrative");
  addMessage("As a new adventurer, you have basic skills but great potential.", "narrative");
  addMessage("Strength increases HP and physical damage", "system");
  addMessage("Agility increases defense", "system");
  addMessage("Intelligence increases MP and magic damage", "system");
   addMessage("When you level up, use the + buttons to improve your stats!", "system");
  addMessage(worldMap[gameState.currentLocationId].description, "narrative");
  addMessage("Use the direction buttons to explore the world around you.", "system");
  
  // Configurar event listeners
  setupEventListeners();
  setupCollapsibleMenus();
  setupStatButtons(); // <-- AÑADIR ESTA LÍNEA
  toggleCombatNavigationMenus(false); // Iniciar con menú de navegación
  
  // Actualizar UI
  updateUI();
}

// Iniciar cuando el DOM esté cargado
document.addEventListener("DOMContentLoaded", startGame);