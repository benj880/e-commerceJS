const uuid = require('uuid/v1');
const Camera = require('../models/Camera');

/**
 * Données de secours pour les caméras
 * Utilisées lorsque la connexion à MongoDB échoue
 */
const FALLBACK_CAMERAS = [
  {
    _id: '5be1ed3f1c9d440000a730e7',
    name: 'Zurss 50S',
    price: 49900,
    description: 'Découvrez le Zurss 50S, un appareil photo au design vintage qui capture des images intemporelles. Son objectif interchangeable et sa construction robuste en font un compagnon idéal pour les photographes passionnés.',
    lenses: ['35mm', '50mm', '85mm'],
    imageUrl: 'vcam_1.jpg'
  },
  {
    _id: '5be1ed3f1c9d440000a730e8',
    name: 'Plurial Z',
    price: 35500,
    description: 'Le Plurial Z combine technologie moderne et esthétique rétro. Son capteur haute résolution et ses multiples options d\'objectifs permettent une créativité sans limite.',
    lenses: ['28mm', '50mm', '135mm'],
    imageUrl: 'vcam_2.jpg'
  },
  {
    _id: '5be1ed3f1c9d440000a730e9',
    name: 'Nami SX',
    price: 42000,
    description: 'La Nami SX est une caméra compacte haut de gamme offrant une qualité d\'image exceptionnelle. Parfaite pour la photographie de rue et les portraits.',
    lenses: ['24mm', '50mm', '70mm'],
    imageUrl: 'vcam_3.jpg'
  },
  {
    _id: '5be1ed3f1c9d440000a730ea',
    name: 'Azur FX',
    price: 58900,
    description: 'L\'Azur FX est le choix des professionnels exigeants. Avec sa construction en magnésium et son obturateur mécanique, elle offre fiabilité et précision.',
    lenses: ['35mm', '50mm', '105mm', '200mm'],
    imageUrl: 'vcam_4.jpg'
  },
  {
    _id: '5be1ed3f1c9d440000a730eb',
    name: 'Cøpenhague 8',
    price: 39900,
    description: 'Le Cøpenhague 8 est un appareil au design scandinave épuré. Son interface intuitive et sa qualité optique en font un choix élégant pour tous les photographes.',
    lenses: ['40mm', '60mm', '90mm'],
    imageUrl: 'vcam_5.jpg'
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

exports.getAllCameras = (req, res, next) => {
  Camera.find().then(
    (cameras) => {
      const mappedCameras = cameras.map((camera) => {
        camera.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + camera.imageUrl;
        return camera;
      });
      res.status(200).json(mappedCameras);
    }
  ).catch(
    () => {
      // Fallback : utilisation des données de secours si la base de données est indisponible
      console.log('[FALLBACK] Utilisation des données de secours pour les caméras');
      res.status(200).json(addImageUrl(req, FALLBACK_CAMERAS));
    }
  );
};

exports.getOneCamera = (req, res, next) => {
  Camera.findById(req.params.id).then(
    (camera) => {
      if (!camera) {
        // Fallback : recherche dans les données de secours
        var fallback = FALLBACK_CAMERAS.find(function (c) { return c._id === req.params.id; });
        if (fallback) {
          return res.status(200).json(addImageUrl(req, [fallback])[0]);
        }
        return res.status(404).send(new Error('Camera not found!'));
      }
      camera.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + camera.imageUrl;
      res.status(200).json(camera);
    }
  ).catch(
    () => {
      // Fallback : recherche dans les données de secours
      var fallback = FALLBACK_CAMERAS.find(function (c) { return c._id === req.params.id; });
      if (fallback) {
        console.log('[FALLBACK] Utilisation des données de secours pour caméra ' + req.params.id);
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
exports.orderCameras = (req, res, next) => {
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
      Camera.findById(productId).then(
        (camera) => {
          if (!camera) {
            // Fallback : recherche dans les données de secours
            var fallback = FALLBACK_CAMERAS.find(function (c) { return c._id === productId; });
            if (fallback) {
              return resolve(addImageUrl(req, [fallback])[0]);
            }
            reject('Camera not found: ' + productId);
          }
          camera.imageUrl = req.protocol + '://' + req.get('host') + '/images/' + camera.imageUrl;
          resolve(camera);
        }
      ).catch(
        () => {
          // Fallback : recherche dans les données de secours
          var fallback = FALLBACK_CAMERAS.find(function (c) { return c._id === productId; });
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
    (cameras) => {
      const orderId = uuid();
      return res.status(201).json({
        contact: req.body.contact,
        products: cameras,
        orderId: orderId
      })
    }
  ).catch(
    (error) => {
      return res.status(500).json(new Error(error));
    }
  );
};
