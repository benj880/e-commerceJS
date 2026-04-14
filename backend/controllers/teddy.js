const uuid = require('uuid/v1');
const Teddy = require('../models/Teddy');

/**
 * Données de secours pour les peluches
 * Utilisées lorsque la connexion à MongoDB échoue
 */
const FALLBACK_TEDDIES = [
  {
    _id: '5be9bc241c9d440000c13f01',
    name: 'Nounours Câlin',
    price: 2500,
    description: 'Un adorable nounours tout doux, parfait pour les câlins. Fabriqué avec des matériaux hypoallergéniques et un rembourrage moelleux de qualité supérieure.',
    colors: ['Marron', 'Beige', 'Blanc'],
    imageUrl: 'teddy_1.jpg'
  },
  {
    _id: '5be9bc241c9d440000c13f02',
    name: 'Teddy Vintage',
    price: 3500,
    description: 'Un ours en peluche au style rétro avec un nœud papillon élégant. Chaque pièce est cousue à la main avec un souci du détail exceptionnel.',
    colors: ['Doré', 'Gris', 'Crème'],
    imageUrl: 'teddy_2.jpg'
  },
  {
    _id: '5be9bc241c9d440000c13f03',
    name: 'Ourson Polaire',
    price: 2900,
    description: 'Inspiré des ours polaires, cette peluche douce comme la neige apportera chaleur et réconfort. Idéale comme cadeau pour toutes les occasions.',
    colors: ['Blanc', 'Bleu ciel', 'Rose'],
    imageUrl: 'teddy_3.jpg'
  },
  {
    _id: '5be9bc241c9d440000c13f04',
    name: 'Grizzly Aventurier',
    price: 4200,
    description: 'Un grand ours en peluche robuste et attachant, habillé pour l\'aventure. Sa taille généreuse en fait un compagnon de jeu parfait pour les enfants.',
    colors: ['Brun', 'Noir', 'Roux'],
    imageUrl: 'teddy_4.jpg'
  },
  {
    _id: '5be9bc241c9d440000c13f05',
    name: 'Mini Panda',
    price: 1800,
    description: 'Un petit panda en peluche au look irrésistible. Compact et léger, il se glisse facilement dans un sac pour accompagner les enfants partout.',
    colors: ['Noir et Blanc', 'Rose et Blanc', 'Bleu et Blanc'],
    imageUrl: 'teddy_5.jpg'
  }
];

/**
 * Ajoute l'URL complète des images aux données
 */
function addImageUrl(req, items) {
  return items.map(function (item) {
    var obj = Object.assign({}, item);
    if (obj.imageUrl && !obj.imageUrl.startsWith('http')) {
      obj.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + obj.imageUrl;
    }
    return obj;
  });
}

exports.getAllTeddies = (req, res, next) => {
  Teddy.find().then(
    (teddies) => {
      const mappedTeddies = teddies.map((teddy) => {
        teddy.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + teddy.imageUrl;
        return teddy;
      });
      res.status(200).json(mappedTeddies);
    }
  ).catch(
    () => {
      console.log('[FALLBACK] Utilisation des données de secours pour les peluches');
      res.status(200).json(addImageUrl(req, FALLBACK_TEDDIES));
    }
  );
};

exports.getOneTeddy = (req, res, next) => {
  Teddy.findById(req.params.id).then(
    (teddy) => {
      if (!teddy) {
        var fallback = FALLBACK_TEDDIES.find(function (t) { return t._id === req.params.id; });
        if (fallback) {
          return res.status(200).json(addImageUrl(req, [fallback])[0]);
        }
        return res.status(404).send(new Error('Teddy not found!'));
      }
      teddy.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + teddy.imageUrl;
      res.status(200).json(teddy);
    }
  ).catch(
    () => {
      var fallback = FALLBACK_TEDDIES.find(function (t) { return t._id === req.params.id; });
      if (fallback) {
        console.log('[FALLBACK] Utilisation des données de secours pour peluche ' + req.params.id);
        return res.status(200).json(addImageUrl(req, [fallback])[0]);
      }
      res.status(500).send(new Error('Database error!'));
    }
  )
};

/**
 *
 * Expects request to contain:
 * contact: {
 *   firstName: string,
 *   lastName: string,
 *   address: string,
 *   city: string,
 *   email: string
 * }
 * products: [string] <-- array of product _id
 *
 */
exports.orderTeddies = (req, res, next) => {
  if (!req.body.contact ||
    !req.body.contact.firstName ||
    !req.body.contact.lastName ||
    !req.body.contact.address ||
    !req.body.contact.city ||
    !req.body.contact.email ||
    !req.body.products) {
    return res.status(400).send(new Error('Bad request!'));
  }
  let queries = [];
  for (let productId of req.body.products) {
    const queryPromise = new Promise((resolve, reject) => {
      Teddy.findById(productId).then(
        (teddy) => {
          if (!teddy) {
            var fallback = FALLBACK_TEDDIES.find(function (t) { return t._id === productId; });
            if (fallback) {
              return resolve(addImageUrl(req, [fallback])[0]);
            }
            reject('Teddy not found: ' + productId);
          }
          teddy.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + teddy.imageUrl;
          resolve(teddy);
        }
      ).catch(
        () => {
          var fallback = FALLBACK_TEDDIES.find(function (t) { return t._id === productId; });
          if (fallback) {
            return resolve(addImageUrl(req, [fallback])[0]);
          }
          reject('Database error!');
        }
      )
    });
    queries.push(queryPromise);
  }
  Promise.all(queries).then(
    (teddies) => {
      const orderId = uuid();
      return res.status(201).json({
        contact: req.body.contact,
        products: teddies,
        orderId: orderId
      })
    }
  ).catch(
    (error) => {
      return res.status(500).json(new Error(error));
    }
  );
};
