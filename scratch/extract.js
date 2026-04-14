const fs = require('fs');
const pdf = require('pdf-parse');

let dataBuffer = fs.readFileSync('../Présentation Orale du Projet Ecommerce (1).pdf');

pdf(dataBuffer).then(function(data) {
    fs.writeFileSync('../pdf_content.txt', data.text);
    console.log("SUCCESS!");
}).catch(function(err) {
    console.error("ERROR:", err);
});
