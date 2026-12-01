function calculateDiet() {
    const age = parseInt(document.getElementById('user-age').value, 10);
    const weight = parseFloat(document.getElementById('user-weight').value);
    const height = parseFloat(document.getElementById('user-height').value);
    const goal = document.getElementById('goal').value;
    const diet = document.getElementById('diet').value;
    const activity = document.getElementById('activity').value;
    const focus = document.getElementById('focus').value;
    const errorEl = document.getElementById('dietError');

    if (isNaN(age) || age < 10 || age > 120) {
        if (errorEl) {
            errorEl.textContent = 'Please enter a valid age between 10 and 120.';
            errorEl.classList.add('visible');
        }
        return;
    }
    if (isNaN(weight) || weight < 20 || weight > 300) {
        if (errorEl) {
            errorEl.textContent = 'Please enter a valid weight between 20 and 300 kg.';
            errorEl.classList.add('visible');
        }
        return;
    }
    if (isNaN(height) || height < 80 || height > 250) {
        if (errorEl) {
            errorEl.textContent = 'Please enter a valid height between 80 and 250 cm.';
            errorEl.classList.add('visible');
        }
        return;
    }
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
    }

    // Calculate BMR (Mifflin-St Jeor baseline)
    const bmr = 10 * weight + 6.25 * height - 5 * age + 5;

    const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        extra: 1.9
    };
    const calorieMultiplier = activityMultipliers[activity] || 1.2;

    let totalCalories = bmr * calorieMultiplier;
    if (goal === 'gain') {
        totalCalories += 500;
    } else if (goal === 'lose') {
        totalCalories = Math.max(1200, totalCalories - 500);
    }

    const protein = (totalCalories * 0.25) / 4;
    const carbs = (totalCalories * 0.50) / 4;
    const fats = (totalCalories * 0.25) / 9;

    const focusLabels = {
        arms: 'Arms',
        chest: 'Chest',
        legs: 'Legs',
        muscle: 'Muscle Gain',
        'fat-loss': 'Fat Loss',
        'full-body': 'Full Body'
    };

    const foodSuggestions = diet === 'veg'
        ? 'Oats, Paneer, Dal, Curd, Chickpeas, Brown Rice, Almonds, Seasonal Vegetables & Fruits.'
        : 'Eggs, Chicken Breast, Fish, Greek Yogurt, Oats, Brown Rice, Nuts & Vegetables.';

    document.getElementById('calories').innerText = `${Math.round(totalCalories)} kcal`;
    document.getElementById('protein').innerText = `${Math.round(protein)} g`;
    document.getElementById('carbs').innerText = `${Math.round(carbs)} g`;
    document.getElementById('fats').innerText = `${Math.round(fats)} g`;
    document.getElementById('dietType').innerText = `Diet Type: ${diet === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}`;
    document.getElementById('focusArea').innerText = `Focus Area: ${focusLabels[focus] || focus}`;
    document.getElementById('foodSuggestions').innerText = `Food Suggestions: ${foodSuggestions}`;
}

function openDiet() {
    if (typeof Removebook === 'function') {
        Removebook();
    }
    const modal = document.querySelector('.deit-container');
    if (modal) modal.classList.add('deit-container-open');
}

function closeDiet() {
    const modal = document.querySelector('.deit-container');
    if (modal) modal.classList.remove('deit-container-open');
}
