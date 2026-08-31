const mongoose = require("mongoose");



const seanceSchema = new mongoose.Schema(


{


// =====================================================
// REFERENCES PEDAGOGIQUES
// =====================================================


module:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Module",
    required:true
},



formateur:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Formateur",
    required:true
},



groupe:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Groupe",
    required:true
},



salle:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Salle",
    required:true
},





planning:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Planning",
    required:true
},



// Affectation source conservee pour synchroniser le suivi du planning.
// Elle reste facultative pour les anciennes seances deja en base.
affectation:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Affectation",
    default:null
},



departement:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Departement",
    required:true
},





// =====================================================
// DATE ET HORAIRE
// =====================================================



date:{
    type:Date,
    required:true
},



// Exemple : lundi
jour:{
    type:String,
    required:true
},



// Format FullCalendar
// "08:30"
start:{
    type:String,
    required:true
},



// "11:00"
end:{
    type:String,
    required:true
},



heureDebut:{
    type:String,
    required:true
},



heureFin:{
    type:String,
    required:true
},





// durée réelle en minutes
// Exemple : 150 minutes

duree:{
    type:Number,
    default:150
},





// numéro semaine semestre

semaine:{
    type:Number,
    default:null
},






// =====================================================
// TYPE SEANCE
// =====================================================


typeSeance:{


    type:String,


    enum:[

        "COURS",
        "TP",
        "TD",
        "EXAMEN"

    ],


    default:"COURS"

},





// =====================================================
// ETAT
// =====================================================


etat:{


    type:String,


    enum:[

        "PLANIFIEE",
        "REALISEE",
        "ANNULEE"

    ],


    default:"PLANIFIEE"


},






// =====================================================
// GENERATION
// =====================================================


source:{


    type:String,


    enum:[

        "AUTO",
        "MANUEL"

    ],


    default:"AUTO"

}



},


{

timestamps:true

});





// Index pour accélérer les recherches de conflits

seanceSchema.index({

    departement:1,
    date:1

});



seanceSchema.index({

    formateur:1,
    date:1,
    heureDebut:1,
    heureFin:1

});



seanceSchema.index({

    groupe:1,
    date:1

});



seanceSchema.index({

    salle:1,
    date:1

});



// Accelere le recalcul du suivi pedagogique et l'archivage automatique.
seanceSchema.index({

    planning:1,
    etat:1

});





module.exports =
mongoose.models.Seance ||
mongoose.model(
    "Seance",
    seanceSchema
);
