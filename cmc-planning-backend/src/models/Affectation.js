const mongoose = require("mongoose");


// =====================================================
// AFFECTATION MODEL CMC
//
// Une affectation représente:
//
// Groupe
// +
// Module
// +
// Formateur
//
// Créée AVANT le planning
//
// Le planning CONSOMME les affectations
//
// =====================================================


const affectationSchema = new mongoose.Schema(
{

// =====================================================
// GROUPE
// =====================================================

groupe:{

    type:mongoose.Schema.Types.ObjectId,

    ref:"Groupe",

    required:true

},



// =====================================================
// MODULE
// =====================================================

module:{

    type:mongoose.Schema.Types.ObjectId,

    ref:"Module",

    required:true

},



// =====================================================
// FORMATEUR
//
// Peut être null
//
// Exemple:
// Français -> Sara
// Arabe -> null
//
// =====================================================

formateur:{

    type:mongoose.Schema.Types.ObjectId,

    ref:"Formateur",

    default:null

},



// =====================================================
// DEPARTEMENT
// =====================================================

departement:{

    type:mongoose.Schema.Types.ObjectId,

    ref:"Departement",

    required:true

},



// =====================================================
// SUIVI PEDAGOGIQUE
//
// Le volume vient du module
//
// Exemple:
// Français : 30h
//
// =====================================================


heures_prevues:{

    type:Number,

    default:0

},



// heures déjà générées
// par le planning

heures_planifiees:{

    type:Number,

    default:0

},



// heures réalisées

heures_realisees:{

    type:Number,

    default:0

},



// reste à faire

heures_restantes:{

    type:Number,

    default:0

},



// module terminé ?

termine:{

    type:Boolean,

    default:false

},



// =====================================================
// SOURCE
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




// =====================================================
// INDEX
// =====================================================
//
// Evite doublons:
//
// APL1 + Français + Sara
//
// Un même groupe/module peut être assuré par plusieurs formateurs.
//
// =====================================================


affectationSchema.index(
{
    groupe:1,
    module:1,
    formateur:1,
    departement:1
},
{
    unique:true
});





// =====================================================
// CALCUL PROGRESSION
// =====================================================


affectationSchema.pre(
"save",
function(next){


    this.heures_restantes =
    Math.max(

        Number(this.heures_prevues || 0)
        -
        Number(this.heures_planifiees || 0),

        0

    );


    this.termine =
    this.heures_restantes === 0;


    next();

});





// =====================================================
// AJOUT HEURES PLANIFIEES
// =====================================================


affectationSchema.methods.ajouterHeures =
function(nombre){


    this.heures_planifiees +=
    Number(nombre || 0);



    this.heures_restantes =
    Math.max(

        this.heures_prevues
        -
        this.heures_planifiees,

        0

    );



    this.termine =
    this.heures_restantes === 0;



};





// =====================================================
// VERIFIER FIN
// =====================================================


affectationSchema.methods.estTerminee =
function(){

    return this.termine;

};





module.exports =

mongoose.models.Affectation

||

mongoose.model(
    "Affectation",
    affectationSchema
);
