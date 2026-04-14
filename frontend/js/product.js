/**
 * @author Orinoco Team
 * @version 1.0.0
 */


const API_BASE_URL = 'http://localhost:3000/api';


const CATEGORIES = {
  cameras: {
    endpoint: '/cameras',
    label: 'Caméras',
    emoji: '📷',
    optionField: 'lenses',
    optionLabel: 'Objectif',
    optionIcon: '🔍'
  },
  teddies: {
    endpoint: '/teddies',
    label: 'Peluches',
    emoji: '🧸',
    optionField: 'colors',
    optionLabel: 'Couleur',
    optionIcon: '🎨'
  },
  furniture: {
    endpoint: '/furniture',
    label: 'Meubles',
    emoji: '🪑',
    optionField: 'varnish',
    optionLabel: 'Vernis',
    optionIcon: '✨'
  }
};



/**
 * @param {number} priceInCents
 * @returns {string}
 */
function formatPrice(priceInCents) {
  return (priceInCents / 100).toFixed(2).replace('.', ',') + ' €';
}

/**
 * @returns {URLSearchParams}
 */
function getUrlParams() {
  return new URLSearchParams(window.location.search);
}

/**
 * @returns {Array}
 */
function getCart() {
  var cart = localStorage.getItem('orinoco_cart');
  return cart ? JSON.parse(cart) : [];
}

/**
 * @param {Array}
 */
function saveCart(cart) {
  localStorage.setItem('orinoco_cart', JSON.stringify(cart));
}

/**
 * @param {number}
 */
function updateCartBadge() {
  var cart = getCart();
  var totalItems = cart.reduce(function (total, item) {
    return total + item.quantity;
  }, 0);
  var badge = document.getElementById('cart-badge');
  if (badge) {
    badge.textContent = totalItems;
  }
}


/**
 * @param {string} category
 * @param {string} id
 * @returns {Promise<Object>} 
 */
function fetchProductById(category, id) {
  var endpoint = CATEGORIES[category].endpoint;

  return new Promise(function (resolve, reject) {
    fetch(API_BASE_URL + endpoint + '/' + id)
      .then(function (response) {
        if (!response.ok) {
          reject(new Error('Produit non trouvé (HTTP ' + response.status + ')'));
          return;
        }
        return response.json();
      })
      .then(function (product) {
        if (product) {
          product.category = category;
          resolve(product);
        }
      })
      .catch(function (error) {
        reject(error);
      });
  });
}



/**
 * @param {Object} product
 */
function displayProduct(product) {
  var categoryInfo = CATEGORIES[product.category];

  document.title = 'Orinoco | ' + product.name;

  var img = document.getElementById('product-img');
  img.src = product.imageUrl;
  img.alt = product.name;

  document.getElementById('product-category-badge').textContent =
    categoryInfo.emoji + ' ' + categoryInfo.label;

  document.getElementById('product-detail-name').textContent = product.name;
  document.getElementById('product-detail-price').textContent = formatPrice(product.price);

  document.getElementById('product-detail-description').textContent = product.description;
  setupCustomizationOptions(product, categoryInfo);

  document.getElementById('product-loader').style.display = 'none';
  document.getElementById('product-detail').style.display = 'grid';
}

/**
 * @param {Object} product
 * @param {Object} categoryInfo
 */
function setupCustomizationOptions(product, categoryInfo) {
  var label = document.getElementById('customization-label');
  label.textContent = categoryInfo.optionIcon + ' ' + categoryInfo.optionLabel + ' :';
  label.setAttribute('for', 'customization-select');

  var select = document.getElementById('customization-select');
  select.innerHTML = '';

  var options = product[categoryInfo.optionField];
  if (options && options.length > 0) {
    options.forEach(function (option) {
      var optionElement = document.createElement('option');
      optionElement.value = option;
      optionElement.textContent = option;
      select.appendChild(optionElement);
    });
  } else {
    var defaultOption = document.createElement('option');
    defaultOption.value = 'standard';
    defaultOption.textContent = 'Standard';
    select.appendChild(defaultOption);
  }
}


/**
 * @param {Object} product
 */
function addToCart(product) {
  var cart = getCart();
  var selectedOption = document.getElementById('customization-select').value;
  var quantity = parseInt(document.getElementById('quantity-input').value, 10);
  if (isNaN(quantity) || quantity < 1) {
    quantity = 1;
  }
  if (quantity > 10) {
    quantity = 10;
  }

  var existingIndex = cart.findIndex(function (item) {
    return item.id === product._id && item.selectedOption === selectedOption;
  });

  if (existingIndex !== -1) {
    cart[existingIndex].quantity += quantity;
    if (cart[existingIndex].quantity > 10) {
      cart[existingIndex].quantity = 10;
    }
  } else {
    cart.push({
      id: product._id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      category: product.category,
      quantity: quantity,
      selectedOption: selectedOption
    });
  }

  saveCart(cart);
  updateCartBadge();
  showCartConfirmation();
}

/**
 * @param {Object} product
 */
function showCartConfirmation() {
  var confirmation = document.getElementById('cart-confirmation');
  confirmation.style.display = 'block';

  setTimeout(function () {
    confirmation.style.display = 'none';
  }, 3000);
}


/**
 * @param {Object} product
 */
function initializeQuantityControls() {
  var quantityInput = document.getElementById('quantity-input');
  var minusBtn = document.getElementById('quantity-minus');
  var plusBtn = document.getElementById('quantity-plus');

  minusBtn.addEventListener('click', function () {
    var currentValue = parseInt(quantityInput.value, 10);
    if (currentValue > 1) {
      quantityInput.value = currentValue - 1;
    }
  });

  plusBtn.addEventListener('click', function () {
    var currentValue = parseInt(quantityInput.value, 10);
    if (currentValue < 10) {
      quantityInput.value = currentValue + 1;
    }
  });

  quantityInput.addEventListener('change', function () {
    var value = parseInt(quantityInput.value, 10);
    if (isNaN(value) || value < 1) {
      quantityInput.value = 1;
    } else if (value > 10) {
      quantityInput.value = 10;
    }
  });
}


/**
 * @param {Object} product
 */
document.addEventListener('DOMContentLoaded', function () {
  updateCartBadge();
  initializeQuantityControls();

  var params = getUrlParams();
  var productId = params.get('id');
  var category = params.get('category');

  if (!productId || !category || !CATEGORIES[category]) {
    document.getElementById('product-loader').style.display = 'none';
    document.getElementById('error-message').style.display = 'block';
    return;
  }

  fetchProductById(category, productId)
    .then(function (product) {
      displayProduct(product);

      var addToCartBtn = document.getElementById('add-to-cart-btn');
      addToCartBtn.addEventListener('click', function () {
        addToCart(product);
      });
    })
    .catch(function (error) {
      console.error('Erreur lors du chargement du produit :', error);
      document.getElementById('product-loader').style.display = 'none';
      document.getElementById('error-message').style.display = 'block';
    });
});
