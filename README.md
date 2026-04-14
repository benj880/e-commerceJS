# 🛒 Orinoco — Application E-Commerce JavaScript

## Introduction

**Orinoco** est une application web de commerce électronique développée entièrement en **HTML, CSS et JavaScript vanilla** (sans framework front-end). Elle permet aux utilisateurs de parcourir un catalogue de produits artisanaux, de personnaliser leurs choix, de gérer un panier d'achat et de passer une commande.

L'application communique avec un **backend Node.js / Express / MongoDB** via une API REST. Tous les appels à l'API sont gérés à l'aide de **Promesses (Promises)** JavaScript, garantissant un traitement asynchrone propre et lisible.

### Les quatre pages principales

L'application est composée de **quatre pages distinctes** :

| Page | Fichier | Description |
|------|---------|-------------|
| **Page de Vue en Liste** | `index.html` | Affiche tous les produits des trois catégories avec possibilité de filtrage |
| **Page Produit** | `product.html` | Détails d'un produit avec options de personnalisation locales |
| **Page Panier** | `cart.html` | Résumé du panier, prix total et formulaire de commande validé |
| **Page de Confirmation** | `confirmation.html` | Affiche l'identifiant de commande et le prix total après achat |

### Catégories de produits

Le catalogue est organisé en trois catégories artisanales :

- 📷 **Caméras** — Caméras vintage avec choix d'objectifs
- 🧸 **Peluches (Teddies)** — Peluches adorables avec choix de couleurs
- 🪑 **Meubles (Furniture)** — Mobilier en chêne avec choix de vernis

---

## 1. Page de Vue sous Forme de Liste

### Description

La page d'accueil (`index.html`) affiche **l'ensemble des produits** disponibles dans le catalogue Orinoco. Les produits sont présentés sous forme de **grille responsive** avec des cartes élégantes contenant l'image, le nom, la description et le prix de chaque produit.

### Récupération des données via l'API

Les données sont récupérées depuis le backend via **trois endpoints GET** :

- `GET /api/cameras` — Liste toutes les caméras
- `GET /api/teddies` — Liste toutes les peluches
- `GET /api/furniture` — Liste tous les meubles

### Utilisation des Promesses

Les appels à l'API utilisent **exclusivement des Promesses (Promises)** pour gérer l'asynchrone. Voici le mécanisme utilisé :

```javascript
/**
 * Effectue un appel API GET pour récupérer les données d'une catégorie
 * Utilise fetch() qui retourne une Promesse (Promise)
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
```

Les trois catégories sont chargées **en parallèle** grâce à `Promise.all()` :

```javascript
// Promise.all() attend que TOUTES les promesses soient résolues
Promise.all([
  fetchProducts('/cameras'),
  fetchProducts('/teddies'),
  fetchProducts('/furniture')
]).then(function (results) {
  // results contient les résultats de chaque promesse
  // Fusion et affichage de tous les produits
}).catch(function (error) {
  // Gestion d'erreur si une des requêtes échoue
});
```

### Fonctionnalité de filtrage

L'utilisateur peut filtrer les produits par catégorie grâce à des **boutons de filtre** :
- **Tous les produits** — Affiche l'ensemble du catalogue
- **Caméras** — Affiche uniquement les caméras
- **Peluches** — Affiche uniquement les peluches
- **Meubles** — Affiche uniquement les meubles

Le filtrage est effectué côté client sur les données déjà chargées, sans appel API supplémentaire.

---

## 2. Page de Produits

### Description

La page produit (`product.html`) affiche les **détails complets** d'un produit sélectionné. L'utilisateur y accède en cliquant sur une carte produit depuis la page d'accueil.

Les informations affichées sont :
- L'**image** du produit en grand format
- Le **nom** du produit
- Le **prix** formaté en euros
- La **description** détaillée
- La **catégorie** du produit (badge visuel)

### Récupération des données

Le produit est récupéré via un appel API GET individuel avec une **Promesse** :

```javascript
function fetchProductById(category, id) {
  return new Promise(function (resolve, reject) {
    fetch(API_BASE_URL + endpoint + '/' + id)
      .then(function (response) {
        if (!response.ok) {
          reject(new Error('Produit non trouvé'));
          return;
        }
        return response.json();
      })
      .then(function (product) {
        resolve(product);
      })
      .catch(function (error) {
        reject(error);
      });
  });
}
```

### Options de personnalisation

Chaque catégorie de produit offre une **option de personnalisation** :

| Catégorie | Option | Champ API |
|-----------|--------|-----------|
| Caméras | Choix d'objectif | `lenses` |
| Peluches | Choix de couleur | `colors` |
| Meubles | Choix de vernis | `varnish` |

> ⚠️ **IMPORTANT : Les options de personnalisation sont strictement LOCALES et ne sont PAS envoyées au serveur.**

Les choix de personnalisation sont stockés uniquement dans le `localStorage` du navigateur avec le reste du panier. Lors de la commande, seuls l'objet `contact` et le tableau de `product_ids` sont transmis au serveur. **Aucune donnée de personnalisation n'est incluse dans la requête POST.**

```javascript
// L'option choisie est sauvegardée LOCALEMENT dans le localStorage
cart.push({
  id: product._id,
  name: product.name,
  price: product.price,
  imageUrl: product.imageUrl,
  category: product.category,
  quantity: quantity,
  selectedOption: selectedOption  // LOCAL UNIQUEMENT — jamais envoyé au serveur
});
```

---

## 3. Page Panier

### Description

La page panier (`cart.html`) présente un **résumé complet** des produits ajoutés par l'utilisateur. Elle est divisée en trois sections principales :

1. **Liste des articles** — Chaque article affiche son image, nom, option choisie, quantité et prix
2. **Résumé du prix** — Le prix total de tous les articles est calculé et affiché
3. **Formulaire de commande** — L'utilisateur remplit ses informations de livraison

### Résumé des produits et prix total

Le panier est géré via le `localStorage`. Le prix total est calculé dynamiquement :

```javascript
var totalPrice = cart.reduce(function (total, item) {
  return total + (item.price * item.quantity);
}, 0);
```

L'utilisateur peut :
- **Supprimer** un article individuel du panier
- **Vider** entièrement le panier

### Formulaire de commande

Le formulaire de commande contient **5 champs obligatoires** correspondant à l'objet `contact` attendu par l'API :

| Champ | Type | Validation |
|-------|------|------------|
| `firstName` | `string` | Non vide, minimum 2 caractères |
| `lastName` | `string` | Non vide, minimum 2 caractères |
| `address` | `string` | Non vide, minimum 5 caractères |
| `city` | `string` | Non vide, minimum 2 caractères |
| `email` | `string` | Non vide, format email valide (regex) |

### Validation des entrées utilisateur

**Toutes les entrées utilisateur sont validées AVANT l'envoi à l'API.** La validation vérifie :

1. **La présence** de chaque champ (non vide)
2. **Le type** de chaque champ (doit être une `string`)
3. **La longueur minimale** pour éviter les données trop courtes
4. **Le format de l'email** via une expression régulière

```javascript
function validateForm() {
  var isValid = true;

  // Vérification du type et de la présence de chaque champ
  if (typeof firstName !== 'string' || firstName.length === 0) {
    showFieldError('firstName', 'Le prénom est requis.');
    isValid = false;
  }

  // Validation de l'email avec une regex
  if (!EMAIL_REGEX.test(email)) {
    showFieldError('email', 'Veuillez entrer une adresse email valide.');
    isValid = false;
  }

  // Si la validation échoue, retourne null
  if (!isValid) return null;

  // Retourne l'objet contact validé
  return { firstName, lastName, address, city, email };
}
```

Les erreurs de validation sont affichées en temps réel sous chaque champ concerné.

### Envoi de la commande

Le payload POST envoyé au serveur respecte **strictement** le format attendu :

```javascript
var payload = {
  contact: {
    firstName: "string",    // Prénom de l'utilisateur
    lastName: "string",     // Nom de l'utilisateur
    address: "string",      // Adresse de livraison
    city: "string",         // Ville de livraison
    email: "string"         // Adresse email
  },
  products: ["string"]      // Tableau de strings (product_ids)
};
```

L'envoi utilise une **Promesse** avec `fetch()` en méthode POST :

```javascript
var orderPromise = new Promise(function (resolve, reject) {
  fetch(API_BASE_URL + orderEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
    .then(function (response) {
      if (!response.ok) reject(new Error('Erreur HTTP'));
      return response.json();
    })
    .then(function (data) { resolve(data); })
    .catch(function (error) { reject(error); });
});
```

---

## 4. Page de Confirmation

### Objectif

La page de confirmation (`confirmation.html`) est affichée **après le placement réussi d'une commande**. Son objectif est de confirmer à l'utilisateur que sa commande a bien été enregistrée.

### Informations affichées

La page affiche deux informations essentielles :

1. **L'identifiant unique de commande (`orderId`)** — Un UUID v1 généré par le serveur backend, permettant de tracer la commande
2. **Le prix total de la commande** — Le montant total calculé côté client, affiché en euros

Ces informations sont récupérées depuis le `localStorage` où elles ont été sauvegardées par la page panier après la réponse réussie de l'API.

```javascript
function displayConfirmation() {
  var orderInfo = JSON.parse(localStorage.getItem('orinoco_last_order'));
  
  // Affichage de l'identifiant de commande
  document.getElementById('order-id').textContent = orderInfo.orderId;
  
  // Affichage du prix total
  document.getElementById('confirmation-total-price').textContent = 
    formatPrice(orderInfo.totalPrice);
  
  // Nettoyage du localStorage
  localStorage.removeItem('orinoco_last_order');
}
```

La page inclut également un **bouton de retour à l'accueil** pour permettre à l'utilisateur de continuer ses achats.

---

## Revue de Code / Réflexion Technique

### Validation des entrées utilisateur

La validation des entrées utilisateur est une étape **cruciale** avant tout envoi de données au serveur. Elle est implémentée dans le fichier `js/cart.js` et suit un processus rigoureux en plusieurs étapes.

### Étapes de validation avant l'envoi au serveur

#### Étape 1 : Récupération et nettoyage des valeurs

Toutes les valeurs des champs sont récupérées et nettoyées avec `.trim()` pour supprimer les espaces superflus :

```javascript
var firstName = document.getElementById('firstName').value.trim();
var lastName = document.getElementById('lastName').value.trim();
var address = document.getElementById('address').value.trim();
var city = document.getElementById('city').value.trim();
var email = document.getElementById('email').value.trim();
```

#### Étape 2 : Validation du type et de la présence

Chaque champ est vérifié pour s'assurer qu'il est bien de type `string` et qu'il n'est pas vide :

```javascript
// Vérification du type (string) et de la présence (non vide)
if (typeof firstName !== 'string' || firstName.length === 0) {
  showFieldError('firstName', 'Le prénom est requis.');
  isValid = false;
}
```

#### Étape 3 : Validation de la longueur minimale

Les champs texte doivent respecter une longueur minimale pour éviter les données aberrantes :
- `firstName` : minimum 2 caractères
- `lastName` : minimum 2 caractères
- `address` : minimum 5 caractères
- `city` : minimum 2 caractères

#### Étape 4 : Validation du format email

L'email est validé avec une expression régulière stricte :

```javascript
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

if (!EMAIL_REGEX.test(email)) {
  showFieldError('email', 'Veuillez entrer une adresse email valide.');
  isValid = false;
}
```

#### Étape 5 : Validation du tableau products

Avant l'envoi, le tableau `products` est validé pour s'assurer qu'il est bien un **tableau de strings** :

```javascript
// Vérification que products est un tableau
if (!Array.isArray(payload.products)) {
  console.error('Erreur : products doit être un tableau.');
  return;
}

// Vérification que chaque élément est une string
var allStrings = payload.products.every(function (id) {
  return typeof id === 'string';
});
```

### Spécification des champs requis pour le POST

Le payload de la requête POST doit contenir exactement :

**Objet `contact`** (5 champs obligatoires, tous de type `string`) :

| Champ | Type | Description |
|-------|------|-------------|
| `firstName` | `string` | Prénom de l'utilisateur |
| `lastName` | `string` | Nom de l'utilisateur |
| `address` | `string` | Adresse de livraison |
| `city` | `string` | Ville de livraison |
| `email` | `string` | Adresse email de contact |

**Tableau `products`** :

| Champ | Type | Description |
|-------|------|-------------|
| `products` | `Array<string>` | Tableau de chaînes de caractères représentant les `_id` des produits |

Chaque `product_id` dans le tableau est un identifiant MongoDB sous forme de **string**. Si un produit a une quantité supérieure à 1, son `_id` apparaît **plusieurs fois** dans le tableau.

### Architecture technique

```
frontend/
├── index.html           # Page de vue en liste (accueil)
├── product.html         # Page détail d'un produit
├── cart.html             # Page panier et formulaire de commande
├── confirmation.html     # Page de confirmation de commande
├── css/
│   └── style.css        # Feuille de style unique (design system complet)
└── js/
    ├── app.js           # Logique de la page d'accueil (fetch + filtres)
    ├── product.js       # Logique de la page produit (détails + panier)
    ├── cart.js          # Logique du panier (validation + commande POST)
    └── confirmation.js  # Logique de la page de confirmation
```

### Choix techniques

- **Vanilla JavaScript** : Aucun framework front-end (React, Vue, Angular) n'est utilisé. Tout le code est écrit en JavaScript pur.
- **Promesses explicites** : Chaque appel API utilise `new Promise()` avec `fetch()` pour un contrôle total du flux asynchrone.
- **localStorage** : Le panier et les données de commande sont persistés dans le `localStorage` du navigateur.
- **Design responsive** : L'interface s'adapte aux écrans mobiles, tablettes et desktops grâce aux media queries CSS.
- **CSS Variables** : Un système de design tokens centralise toutes les valeurs de couleurs, typographie et espacement.

---

## Conclusion

Le projet **Orinoco** est une application e-commerce complète qui démontre la maîtrise des concepts fondamentaux du développement web front-end :

1. **Communication API asynchrone** — Utilisation systématique des **Promesses** (`Promise`, `Promise.all()`, `fetch()`) pour tous les appels réseau, garantissant un code non-bloquant et une gestion propre des erreurs.

2. **Gestion d'état côté client** — Le panier d'achat est entièrement géré via le `localStorage`, permettant une persistance des données entre les pages sans nécessiter de session serveur.

3. **Séparation des responsabilités** — Les options de personnalisation restent **strictement locales** et ne polluent pas les requêtes API. Seules les données nécessaires (`contact` + `products`) sont transmises au serveur.

4. **Validation rigoureuse** — Toutes les entrées utilisateur sont validées côté client avant tout envoi au serveur : vérification du type (`string`), de la présence, de la longueur minimale, et du format (email). Le tableau `products` est validé comme un tableau de `strings`.

5. **Interface utilisateur soignée** — Le design utilise un thème sombre moderne avec des effets de glassmorphism, des animations subtiles et une typographie Inter pour une expérience utilisateur premium et responsive.

Ce projet constitue une démonstration complète d'une application **front-end JavaScript** communiquant avec un **backend REST API**, respectant les bonnes pratiques de développement web moderne.
