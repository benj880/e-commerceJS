const uuid = require('uuid/v1');
const Furniture = require('../models/Furniture');

/**
 * Données de secours pour les meubles
 * Utilisées lorsque la connexion à MongoDB échoue
 */
const FALLBACK_FURNITURE = [
  {
    _id: '5beaae361c9d440000f50c01',
    name: 'Table Fjord',
    price: 89900,
    description: 'Table à manger en chêne massif au design scandinave épuré. Sa finition soignée et ses lignes simples apportent élégance et chaleur à votre intérieur.',
    varnish: ['Naturel', 'Chêne clair', 'Noyer'],
    imageUrl: 'oak_1.jpg'
  },
  {
    _id: '5beaae361c9d440000f50c02',
    name: 'Bureau Nordic',
    price: 65000,
    description: 'Bureau en chêne aux proportions harmonieuses, idéal pour le télétravail. Ses tiroirs intégrés offrent un rangement discret et pratique.',
    varnish: ['Naturel', 'Blanc mat', 'Gris anthracite'],
    imageUrl: 'oak_2.jpg'
  },
  {
    _id: '5beaae361c9d440000f50c03',
    name: 'Étagère Bergen',
    price: 45500,
    description: 'Étagère murale en chêne massif avec un design minimaliste. Parfaite pour exposer livres et objets décoratifs avec style.',
    varnish: ['Chêne naturel', 'Wengé', 'Teck'],
    imageUrl: 'oak_3.jpg'
  },
  {
    _id: '5beaae361c9d440000f50c04',
    name: 'Commode Oslo',
    price: 72000,
    description: 'Commode en chêne avec quatre tiroirs spacieux. Son design intemporel et ses poignées en laiton ajoutent une touche de sophistication.',
    varnish: ['Naturel', 'Chêne fumé', 'Blanc laqué'],
    imageUrl: 'oak_4.jpg'
  },
  {
    _id: '5beaae361c9d440000f50c05',
    name: 'Buffet Copenhague',
    price: 125000,
    description: 'Buffet imposant en chêne massif avec portes coulissantes. Une pièce maîtresse qui combine espace de rangement généreux et esthétique raffinée.',
    varnish: ['Naturel', 'Acajou', 'Ébène'],
    imageUrl: 'oak_5.jpg'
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

exports.getAllFurniture = (req, res, next) => {
  Furniture.find().then(
    (furniture) => {
      const mappedFurniture = furniture.map((item) => {
        item.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + item.imageUrl;
        return item;
      });
      res.status(200).json(mappedFurniture);
    }
  ).catch(
    () => {
      console.log('[FALLBACK] Utilisation des données de secours pour les meubles');
      res.status(200).json(addImageUrl(req, FALLBACK_FURNITURE));
    }
  );
};

exports.getOneFurniture = (req, res, next) => {
  Furniture.findById(req.params.id).then(
    (furniture) => {
      if (!furniture) {
        var fallback = FALLBACK_FURNITURE.find(function (f) { return f._id === req.params.id; });
        if (fallback) {
          return res.status(200).json(addImageUrl(req, [fallback])[0]);
        }
        return res.status(404).send(new Error('Furniture not found!'));
      }
      furniture.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + furniture.imageUrl;
      res.status(200).json(furniture);
    }
  ).catch(
    () => {
      var fallback = FALLBACK_FURNITURE.find(function (f) { return f._id === req.params.id; });
      if (fallback) {
        console.log('[FALLBACK] Utilisation des données de secours pour meuble ' + req.params.id);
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
exports.orderFurniture = (req, res, next) => {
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
      Furniture.findById(productId).then(
        (furniture) => {
          if (!furniture) {
            var fallback = FALLBACK_FURNITURE.find(function (f) { return f._id === productId; });
            if (fallback) {
              return resolve(addImageUrl(req, [fallback])[0]);
            }
            reject('Furniture not found: ' + productId);
          }
          furniture.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + furniture.imageUrl;
          resolve(furniture);
        }
      ).catch(
        () => {
          var fallback = FALLBACK_FURNITURE.find(function (f) { return f._id === productId; });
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
    (furniture) => {
      const orderId = uuid();
      return res.status(201).json({
        contact: req.body.contact,
        products: furniture,
        orderId: orderId
      })
    }
  ).catch(
    (error) => {
      return res.status(500).json(new Error(error));
    }
  );
};
