// ===== NUTRITION LABEL GENERATOR - MAIN SCRIPT =====

// Check authentication
function checkAuth() {
  if (sessionStorage.getItem("loggedIn") !== "true") {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  if (!checkAuth()) return;
  
  const username = sessionStorage.getItem("username") || "User";
  const initials = username.charAt(0).toUpperCase();
  
  // Update navbar display
  if (document.getElementById('usernameDisplay')) {
    document.getElementById('usernameDisplay').textContent = username;
  }
  if (document.getElementById('userAvatar')) {
    document.getElementById('userAvatar').textContent = initials;
  }
  
  // Update mini navbar display (in dropdown toggle)
  if (document.getElementById('usernameDisplayMini')) {
    document.getElementById('usernameDisplayMini').textContent = username;
  }
  if (document.getElementById('userAvatarMini')) {
    document.getElementById('userAvatarMini').textContent = initials;
  }
  
  // Close menu when clicking outside
  document.addEventListener('click', function(event) {
    const dropdown = document.querySelector('.user-dropdown');
    if (dropdown && !dropdown.contains(event.target)) {
      closeUserMenu();
    }
  });
  
  loadIngredients();
});

// Ingredient management
let ingredients = JSON.parse(localStorage.getItem("ingredients") || "[]");

function loadIngredients() {
  const container = document.getElementById('ingredientsList');
  container.innerHTML = '';
  
  ingredients.forEach((ing, index) => {
    const item = createIngredientItem(ing, index);
    container.appendChild(item);
  });
}

function createIngredientItem(ingredient, index) {
  const item = document.createElement('div');
  item.className = 'ingredient-item';
  item.innerHTML = `
    <div class="ingredient-input">
      <input type="text" value="${ingredient.name}" placeholder="Ingredient name" 
             list="ingredientList" onchange="updateIngredient(${index}, 'name', this.value)">
      <input type="number" value="${ingredient.quantity}" placeholder="Quantity" 
             onchange="updateIngredient(${index}, 'quantity', this.value)" step="0.1" min="0">
      <input type="text" value="${ingredient.unit}" placeholder="Unit (g, ml, etc)" 
             onchange="updateIngredient(${index}, 'unit', this.value)">
    </div>
    <button class="remove-ingredient-btn" onclick="removeIngredient(${index})">Remove</button>
  `;
  return item;
}

function addIngredient() {
  ingredients.push({ name: '', quantity: '', unit: '' });
  saveIngredients();
  loadIngredients();
}

function updateIngredient(index, field, value) {
  if (index >= 0 && index < ingredients.length) {
    ingredients[index][field] = value;
    saveIngredients();
  }
}

function removeIngredient(index) {
  if (confirm('Remove this ingredient?')) {
    ingredients.splice(index, 1);
    saveIngredients();
    loadIngredients();
  }
}

function saveIngredients() {
  localStorage.setItem("ingredients", JSON.stringify(ingredients));
}

// Nutrition generation
function generateNutrition() {
  if (ingredients.length === 0) {
    showMessage('errorMessage', '❌ Please add at least one ingredient', 'error');
    return;
  }

  if (ingredients.some(ing => !ing.name || !ing.quantity)) {
    showMessage('errorMessage', '❌ Please fill in all ingredient details', 'error');
    return;
  }

  const validIngredients = ingredients.filter(ing => ing.name && ing.quantity);
  
  if (validIngredients.length === 0) {
    showMessage('errorMessage', '❌ No valid ingredients to process', 'error');
    return;
  }

  // Simulate nutrition calculation
  const nutrition = calculateNutrition(validIngredients);
  displayNutrition(nutrition);
  document.getElementById('downloadBtn').disabled = false;
  
  // Track label generation for current user
  incrementUserLabelsCount();
  
  showMessage('successMessage', '✅ Nutrition label generated successfully!', 'success');
}

function incrementUserLabelsCount() {
  const currentUser = sessionStorage.getItem('username');
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  
  const userIndex = users.findIndex(u => u.username === currentUser);
  if (userIndex !== -1) {
    if (typeof users[userIndex].labelsGenerated !== 'number') {
      users[userIndex].labelsGenerated = 0;
    }
    users[userIndex].labelsGenerated++;
    localStorage.setItem('users', JSON.stringify(users));
  }
}

function calculateNutrition(ingredientsList) {
  // Mock nutrition data per 100g
  const nutritionDatabase = {
    'rice': { calories: 130, protein: 2.7, fat: 0.3, carbs: 28, fiber: 0.4 },
    'milk': { calories: 42, protein: 3.4, fat: 1.0, carbs: 4.8, fiber: 0 },
    'sugar': { calories: 387, protein: 0, fat: 0, carbs: 100, fiber: 0 },
    'butter': { calories: 717, protein: 0.9, fat: 81, carbs: 0.1, fiber: 0 },
    'salt': { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 },
    'wheat flour': { calories: 364, protein: 10.3, fat: 1.0, carbs: 76, fiber: 2.7 },
    'oil': { calories: 884, protein: 0, fat: 100, carbs: 0, fiber: 0 },
    'eggs': { calories: 155, protein: 13, fat: 11, carbs: 1.1, fiber: 0 },
    'cheese': { calories: 402, protein: 25, fat: 33, carbs: 1.3, fiber: 0 },
    'bread': { calories: 265, protein: 9, fat: 3.3, carbs: 49, fiber: 2.7 },
    'chicken': { calories: 165, protein: 31, fat: 3.6, carbs: 0, fiber: 0 },
    'beef': { calories: 250, protein: 26, fat: 17, carbs: 0, fiber: 0 },
    'apple': { calories: 52, protein: 0.3, fat: 0.2, carbs: 14, fiber: 2.4 },
    'banana': { calories: 89, protein: 1.1, fat: 0.3, carbs: 23, fiber: 2.6 },
    'carrot': { calories: 41, protein: 0.9, fat: 0.2, carbs: 10, fiber: 2.8 }
  };

  let totalNutrition = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 };

  ingredientsList.forEach(ing => {
    const key = ing.name.toLowerCase();
    const baseNutrition = nutritionDatabase[key] || {
      calories: 100, protein: 5, fat: 5, carbs: 15, fiber: 1
    };

    const quantity = parseFloat(ing.quantity) || 0;
    const factor = quantity / 100;

    totalNutrition.calories += baseNutrition.calories * factor;
    totalNutrition.protein += baseNutrition.protein * factor;
    totalNutrition.fat += baseNutrition.fat * factor;
    totalNutrition.carbs += baseNutrition.carbs * factor;
    totalNutrition.fiber += baseNutrition.fiber * factor;
  });

  return totalNutrition;
}

function displayNutrition(nutrition) {
  const preview = document.getElementById('previewContent');
  const servingSize = ingredients.reduce((sum, ing) => sum + (parseFloat(ing.quantity) || 0), 0);
  
  preview.innerHTML = `
    <div class="nutrition-label">
      <h3>Nutrition Facts</h3>
      <p style="font-size: 12px; color: #757575; margin: 12px 0;">Serving Size: ${servingSize.toFixed(1)}g</p>
      
      <div class="nutrition-item">
        <strong>Calories</strong>
        <strong>${nutrition.calories.toFixed(0)} kcal</strong>
      </div>
      
      <div style="border-top: 2px solid #2e7d32; margin: 12px 0; padding-top: 12px;">
        <div class="nutrition-item">
          <span>Protein</span>
          <span>${nutrition.protein.toFixed(1)}g</span>
        </div>
        <div class="nutrition-item">
          <span>Fat</span>
          <span>${nutrition.fat.toFixed(1)}g</span>
        </div>
        <div class="nutrition-item">
          <span>Carbohydrates</span>
          <span>${nutrition.carbs.toFixed(1)}g</span>
        </div>
        <div class="nutrition-item">
          <span>Fiber</span>
          <span>${nutrition.fiber.toFixed(1)}g</span>
        </div>
      </div>
    </div>
  `;
}

function downloadLabel() {
  const ingredientSummary = ingredients.map(ing => `${ing.name} - ${ing.quantity}${ing.unit}`).join('\n');
  const label = document.querySelector('.nutrition-label');
  
  if (!label) {
    alert('Please generate a nutrition label first');
    return;
  }

  // Create a simple text-based PDF or download as HTML
  const content = `
Nutrition Label - Generated Report
${new Date().toLocaleDateString()}

INGREDIENTS:
${ingredientSummary}

NUTRITION INFORMATION:
${label.innerText}

Generated using Nutrition Label Generator Pro
  `;

  const element = document.createElement('a');
  element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
  element.setAttribute('download', `nutrition_label_${new Date().getTime()}.txt`);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);

  alert('✅ Nutrition label downloaded successfully!');
}

// ===== USER DROPDOWN MENU FUNCTIONS =====

function toggleUserMenu() {
  const menu = document.getElementById('userDropdownMenu');
  if (menu) {
    menu.classList.toggle('active');
  }
}

function closeUserMenu() {
  const menu = document.getElementById('userDropdownMenu');
  if (menu) {
    menu.classList.remove('active');
  }
}

function switchAccount() {
  closeUserMenu();
  openAccountModal();
}

function openAccountModal() {
  const modal = document.getElementById('accountSwitchModal');
  modal.classList.add('active');
  populateAccountsList();
}

function closeAccountModal() {
  const modal = document.getElementById('accountSwitchModal');
  modal.classList.remove('active');
  document.getElementById('quickLoginUsername').value = '';
  document.getElementById('quickLoginPassword').value = '';
  document.getElementById('newUsername').value = '';
  document.getElementById('newPassword').value = '';
  document.getElementById('createAccountForm').style.display = 'none';
}

function populateAccountsList() {
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const currentUser = sessionStorage.getItem('username');
  const accountsList = document.getElementById('accountsList');
  accountsList.innerHTML = '';

  if (users.length === 0) {
    accountsList.innerHTML = '<p style="text-align: center; color: #7e57c2;">No accounts yet. Create one below!</p>';
    return;
  }

  users.forEach(user => {
    const isCurrent = user.username === currentUser;
    const createdDate = user.createdDate ? new Date(user.createdDate).toLocaleDateString() : 'Unknown';
    const labels = user.labelsGenerated || 0;
    
    const accountHTML = `
      <div class="account-item ${isCurrent ? 'current' : ''}">
        <div class="account-info">
          <div class="account-avatar">${user.username.charAt(0).toUpperCase()}</div>
          <div class="account-details">
            <div class="account-username">${user.username} ${isCurrent ? '✓' : ''}</div>
            <div class="account-stats">📅 ${createdDate} • 📊 ${labels} labels</div>
          </div>
        </div>
        <div class="account-action">
          ${isCurrent ? 
            '<button class="account-btn current-badge">Current</button>' : 
            `<button class="account-btn" onclick="switchToAccount('${user.username}')">Switch</button>`
          }
        </div>
      </div>
    `;
    accountsList.innerHTML += accountHTML;
  });
}

function switchToAccount(username) {
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const user = users.find(u => u.username === username);
  
  if (user) {
    sessionStorage.setItem('loggedIn', 'true');
    sessionStorage.setItem('username', user.username);
    closeAccountModal();
    location.reload();
  } else {
    alert('❌ Account not found!');
  }
}

function quickLogin() {
  const username = document.getElementById('quickLoginUsername').value.trim();
  const password = document.getElementById('quickLoginPassword').value.trim();
  
  if (!username || !password) {
    alert('⚠️ Please enter both username and password!');
    return;
  }
  
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const user = users.find(u => u.username === username && u.password === password);
  
  if (user) {
    sessionStorage.setItem('loggedIn', 'true');
    sessionStorage.setItem('username', user.username);
    closeAccountModal();
    location.reload();
  } else {
    alert('❌ Invalid username or password!');
  }
}

function toggleCreateAccountForm() {
  const form = document.getElementById('createAccountForm');
  form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

function createNewAccount() {
  const username = document.getElementById('newUsername').value.trim();
  const password = document.getElementById('newPassword').value.trim();
  
  if (!username || !password) {
    alert('⚠️ Please fill in all fields!');
    return;
  }
  
  if (username.length < 3) {
    alert('⚠️ Username must be at least 3 characters!');
    return;
  }
  
  if (password.length < 3) {
    alert('⚠️ Password must be at least 3 characters!');
    return;
  }
  
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  
  if (users.find(u => u.username === username)) {
    alert('❌ Username already exists!');
    return;
  }
  
  const newUser = {
    username: username,
    password: password,
    createdDate: new Date().toISOString(),
    labelsGenerated: 0
  };
  
  users.push(newUser);
  localStorage.setItem('users', JSON.stringify(users));
  
  // Auto-login the new account
  sessionStorage.setItem('loggedIn', 'true');
  sessionStorage.setItem('username', newUser.username);
  
  alert('✅ Account created successfully! Logging in...');
  closeAccountModal();
  location.reload();
}

function goToProfile() {
  closeUserMenu();
  alert('👤 Profile page would go here. Currently in MVP.');
}

function goToSettings() {
  closeUserMenu();
  alert('⚙️ Settings page would go here. Currently in MVP.');
}

function logout() {
  if (confirm('Are you sure you want to logout?')) {
    sessionStorage.removeItem('loggedIn');
    sessionStorage.removeItem('username');
    window.location.href = 'login.html';
  }
}

function showMessage(elementId, message, type) {
  const element = document.getElementById(elementId);
  element.innerHTML = `<span>${message}</span>`;
  element.className = `alert alert-${type}`;
  element.style.display = 'flex';

  setTimeout(() => {
    element.style.display = 'none';
  }, 4000);
}