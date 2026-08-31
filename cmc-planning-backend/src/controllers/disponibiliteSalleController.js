const DisponibiliteSalle =
require("../models/DisponibiliteSalle");

const Seance =
require("../models/Seance");




// ===============================
// GET RESERVATIONS SALLES
// ===============================

exports.getAll = async(req,res)=>{


try{


const filter={};



if(!req.isAdmin){

    filter.departement=req.departementId;

}



if(req.isAdmin && req.departementId){

    filter.departement=req.departementId;

}




const data =
await DisponibiliteSalle.find(filter)

.populate("salle")

.populate("formateur")

.populate("groupe")

.populate("module");



res.json(data);



}
catch(error){


console.error(error);

res.status(500).json({

message:"Erreur chargement disponibilités salles"

});


}



};







// ===============================
// GET OCCUPATION COMPLETE
// Planning + réservations
// ===============================


exports.getOccupation = async(req,res)=>{


try{


const filter={};



if(!req.isAdmin){

filter.departement=req.departementId;

}



if(req.isAdmin && req.departementId){

filter.departement=req.departementId;

}






const seances =

await Seance.find(filter)

.populate("salle")

.populate("module")

.populate("formateur")

.populate("groupe");







const reservations =

await DisponibiliteSalle.find(filter)

.populate("salle")

.populate("module")

.populate("formateur")

.populate("groupe");







const events=[];





// séances générées

seances.forEach(s=>{


events.push({

id:s._id,


title:

`${

s.salle?.nom || "Salle"

}

-

${

s.module?.nom_module || ""

}

-

${

s.groupe?.nom_groupe || ""

}`,


jour:s.jour,


start:s.start,

end:s.end,


type:"planning",



salle:s.salle?.nom


});



});








// réservations manuelles


reservations.forEach(r=>{


events.push({

id:r._id,


title:

`${

r.salle?.nom || "Salle"

}

-

${

r.module?.module_nom || ""

}`,


date:r.date,


start:r.heure_debut,


end:r.heure_fin,


type:"reservation",


salle:r.salle?.nom


});


});





res.json(events);



}
catch(error){


console.error(
"occupation error",
error
);


res.status(500).json({

message:"Erreur occupation salles"

});


}



};









// ===============================
// CREATE
// ===============================


exports.create=async(req,res)=>{


try{


const data=await DisponibiliteSalle.create({

...req.body,

departement:req.departementId


});



res.status(201).json(data);



}
catch(error){


console.error(error);


res.status(500).json({

message:error.message

});


}


};










// ===============================
// DELETE
// ===============================


exports.remove=async(req,res)=>{


try{


await DisponibiliteSalle.findByIdAndDelete(

req.params.id

);


res.json({

message:"deleted"

});


}
catch(error){


res.status(500).json({

message:error.message

});


}



};