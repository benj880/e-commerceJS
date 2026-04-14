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
    optionLabel: 'Objectif'
  },
  teddies: {
    endpoint: '/teddies',
    label: 'Peluches',
    emoji: '🧸',
    optionLabel: 'Couleur'
  },
  furniture: {
    endpoint: '/furniture',
    label: 'Meubles',
    emoji: '🪑',
    optionLabel: 'Vernis'
  }
};


let allProducts = [];

let currentFilter = 'all';


/**
 * @param {number} priceInCents - Le prix en centimes
 * @returns {string} Le prix formaté (ex: "29,99 €")
 */
function formatPrice(priceInCents) {
  return (priceInCents / 100).toFixed(2).replace('.', ',') + ' €';
}

/**
 * @returns {Array} 
 */
function getCart() {
  const cart = localStorage.getItem('orinoco_cart');
  return cart ? JSON.parse(cart) : [];
}


function updateCartBadge() {
  const cart = getCart();
  const totalItems = cart.reduce(function (total, item) {
    return total + item.quantity;
  }, 0);
  const badge = document.getElementById('cart-badge');
  if (badge) {
    badge.textContent = totalItems;
  }
}


/**
 * @param {string} endpoint 
 * @returns {Promise<Array>} 
 */
function fetchProducts(endpoint) {
  return new Promise(function (resolve, reject) {
    fetch(API_BASE_URL + endpoint)
      .then(function (response) {
        if (!response.ok) {
          reject(new Error('Erreur HTTP : ' + response.status));
          return;
        }
        return response.json();
      })
      .then(function (data) {
        resolve(data);
      })
      .catch(function (error) {
        reject(error);
      });
  });
}

/**
 * @returns {Promise<void>} 
 */
function loadAllProducts() {
  document.getElementById('products-loader').style.display = 'block';
  document.getElementById('error-message').style.display = 'none';
  document.getElementById('products-grid').innerHTML = '';


  var fetchPromises = [
    fetchProducts(CATEGORIES.cameras.endpoint)
      .then(function (cameras) {
        return cameras.map(function (camera) {
          camera.category = 'cameras';
          return camera;
        });
      }),
    fetchProducts(CATEGORIES.teddies.endpoint)
      .then(function (teddies) {
        return teddies.map(function (teddy) {
          teddy.category = 'teddies';
          return teddy;
        });
      }),
    fetchProducts(CATEGORIES.furniture.endpoint)
      .then(function (furniture) {
        return furniture.map(function (item) {
          item.category = 'furniture';
          return item;
        });
      })
  ];
  Promise.all(fetchPromises)
    .then(function (results) {
      allProducts = [];
      results.forEach(function (categoryProducts) {
        allProducts = allProducts.concat(categoryProducts);
      });

      document.getElementById('products-loader').style.display = 'none';

      displayProducts(allProducts);
    })
    .catch(function (error) {
      console.error('Erreur lors du chargement des produits :', error);
      document.getElementById('products-loader').style.display = 'none';
      document.getElementById('error-message').style.display = 'block';
    });
}

/**
 * @param {Array} products 
 */
function displayProducts(products) {
  var grid = document.getElementById('products-grid');
  grid.innerHTML = '';


  if (products.length === 0) {
    grid.innerHTML = '<p style="text-align: center; color: var(--text-secondary); grid-column: 1 / -1; padding: 2rem;">Aucun produit trouvé dans cette catégorie.</p>';
    return;
  }


  products.forEach(function (product, index) {
    var categoryInfo = CATEGORIES[product.category];
    var card = document.createElement('div');
    card.className = 'product-card fade-in';
    card.style.animationDelay = (index * 0.1) + 's';
    card.innerHTML =
      '<div class="product-card-image-container">' +
      '<img class="product-card-image" src="' + product.imageUrl + '" alt="' + product.name + '" loading="lazy">' +
      '<span class="product-card-category">' + categoryInfo.emoji + ' ' + categoryInfo.label + '</span>' +
      '</div>' +
      '<div class="product-card-info">' +
      '<h3 class="product-card-name">' + product.name + '</h3>' +
      '<p class="product-card-description">' + product.description + '</p>' +
      '<p class="product-card-price">' + formatPrice(product.price) + '</p>' +
      '</div>' +
      '<button class="product-card-btn" id="view-product-' + product._id + '">Voir le produit →</button>';


    card.addEventListener('click', function () {
      window.location.href = 'product.html?id=' + product._id + '&category=' + product.category;
    });
    grid.appendChild(card);
  });
}

/**
 * @param {string} category 
 */
function filterProducts(category) {
  currentFilter = category;

  if (category === 'all') {
    displayProducts(allProducts);
  } else {
    var filtered = allProducts.filter(function (product) {
      return product.category === category;
    });
    displayProducts(filtered);
  }
}
function initializeFilters() {
  var filterButtons = document.querySelectorAll('.filter-btn');

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterButtons.forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      var category = btn.getAttribute('data-category');
      filterProducts(category);
    });
  });
}


document.addEventListener('DOMContentLoaded', function () {
  updateCartBadge();
  initializeFilters();
  loadAllProducts();
});
