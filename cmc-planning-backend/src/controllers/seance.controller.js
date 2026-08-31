const Seance = require("../models/Seance");
const Planning = require("../models/Planning");
const planningService = require("../services/planning");
const { ACTIVE_STATES } = require("../services/planning/constants/planningStates");

// Un planning est modifiable (séances déplaçables / marquables réalisées) tant
// qu'il est ACTIF. On accepte aussi l'ancien état "EN_COURS" (plannings créés
// avant la refonte). Les brouillons et les plannings archivés restent en
// lecture seule pour les séances.
async function getEditablePlanning(seance, departementId) {
    return Planning.findOne({
        _id: seance.planning,
        departement: departementId,
        etat: { $in: ACTIVE_STATES }
    });
}




// =====================================================
// GET ALL SEANCES
// =====================================================


exports.getAll = async(req,res)=>{


    try{


        const activePlanning = await Planning.findOne({
            departement:req.departementId,
            etat:{ $in: ACTIVE_STATES }
        }).select("_id");


        const seances = await Seance.find({

            departement:req.departementId,

            planning:activePlanning?._id || null

        })


        .populate("module")

        .populate("formateur")

        .populate("groupe")

        .populate("salle");




        res.json(seances);



    }
    catch(error){


        console.log(
            "GET SEANCES ERROR:",
            error
        );


        res.status(500).json({

            message:error.message

        });


    }


};









// =====================================================
// GET ONE SEANCE
// =====================================================


exports.getOne = async(req,res)=>{


    try{


        const seance = await Seance.findOne({

            _id:req.params.id,

            departement:req.departementId

        })


        .populate("module")

        .populate("formateur")

        .populate("groupe")

        .populate("salle");





        if(!seance){


            return res.status(404).json({

                message:"Séance introuvable"

            });


        }




        const editablePlanning = await getEditablePlanning(
            seance,
            req.departementId
        );

        if(!editablePlanning){
            return res.status(409).json({
                message:"Cette séance appartient à un planning archivé et est en lecture seule."
            });
        }

        res.json(seance);



    }
    catch(error){


        res.status(500).json({

            message:error.message

        });


    }


};









// =====================================================
// UPDATE SEANCE
// Drag & Drop calendrier
// =====================================================


exports.update = async(req,res)=>{


    try{


        const id =
        req.params.id;



        const departementId =
        req.departementId;


        const current = await Seance.findOne({
            _id:id,
            departement:departementId
        });


        if(!current){
            return res.status(404).json({
                message:"Séance introuvable"
            });
        }



        const editablePlanning = await getEditablePlanning(
            current,
            departementId
        );

        if(!editablePlanning){
            return res.status(409).json({
                message:"Le planning est archivé. Ses séances ne peuvent plus être modifiées."
            });
        }

        const {

            module,

            formateur,

            groupe,

            salle,

            date,

            heureDebut,

            heureFin,

            etat


        } = req.body;


        // A calendar drag only sends the fields that changed. Build a complete
        // session before checking conflicts so omitted values stay untouched.
        const nextSeance = {
            module: module ?? current.module,
            formateur: formateur ?? current.formateur,
            groupe: groupe ?? current.groupe,
            salle: salle ?? current.salle,
            date: date ?? current.date,
            jour: req.body.jour ?? current.jour,
            heureDebut: heureDebut ?? req.body.start ?? current.heureDebut,
            heureFin: heureFin ?? req.body.end ?? current.heureFin,
            start: req.body.start ?? heureDebut ?? current.start,
            end: req.body.end ?? heureFin ?? current.end,
            duree: req.body.duree ?? current.duree ?? 150,
            etat: etat ?? current.etat
        };

        if(!["PLANIFIEE","REALISEE","ANNULEE"].includes(nextSeance.etat)){
            return res.status(400).json({
                message:"État de séance invalide"
            });
        }







        /*
        =====================================
        Vérification conflit formateur
        =====================================
        */


        const conflitFormateur =
        nextSeance.etat === "ANNULEE"
        ?
        null
        :
        await Seance.findOne({

            _id:{
                $ne:id
            },


            departement:departementId,


            formateur:nextSeance.formateur,

            etat:{
                $ne:"ANNULEE"
            },


            date:nextSeance.date,


            heureDebut:{
                $lt:nextSeance.heureFin
            },


            heureFin:{
                $gt:nextSeance.heureDebut
            }


        });




        if(conflitFormateur){


            return res.status(400).json({

                message:
                "Formateur déjà occupé"

            });


        }








        /*
        =====================================
        Vérification conflit salle
        =====================================
        */


        const conflitSalle =
        nextSeance.etat === "ANNULEE"
        ?
        null
        :
        await Seance.findOne({

            _id:{
                $ne:id
            },


            departement:departementId,


            salle:nextSeance.salle,

            etat:{
                $ne:"ANNULEE"
            },


            date:nextSeance.date,


            heureDebut:{
                $lt:nextSeance.heureFin
            },


            heureFin:{
                $gt:nextSeance.heureDebut
            }


        });




        if(conflitSalle){


            return res.status(400).json({

                message:
                "Salle déjà occupée"

            });


        }









        /*
        =====================================
        Vérification conflit groupe
        =====================================
        */


        const conflitGroupe =
        nextSeance.etat === "ANNULEE"
        ?
        null
        :
        await Seance.findOne({

            _id:{
                $ne:id
            },


            departement:departementId,


            groupe:nextSeance.groupe,

            etat:{
                $ne:"ANNULEE"
            },


            date:nextSeance.date,


            heureDebut:{
                $lt:nextSeance.heureFin
            },


            heureFin:{
                $gt:nextSeance.heureDebut
            }


        });





        if(conflitGroupe){


            return res.status(400).json({

                message:
                "Groupe déjà occupé"

            });


        }









        const updated =

        await Seance.findOneAndUpdate(

        {

            _id:id,

            departement:departementId

        },


        {
            $set:nextSeance
        },


        {

            new:true,

            runValidators:true

        })


        .populate("module")

        .populate("formateur")

        .populate("groupe")

        .populate("salle");









        if(!updated){


            return res.status(404).json({

                message:
                "Séance introuvable"

            });


        }





        await planningService.refreshPlanningProgress(
            current.planning
        );

        res.json(updated);



    }
    catch(error){


        console.log(
            "UPDATE SEANCE ERROR:",
            error
        );


        res.status(500).json({

            message:error.message

        });


    }



};









// =====================================================
// DELETE SEANCE
// =====================================================


exports.remove = async(req,res)=>{


    try{


        const current = await Seance.findOne({

            _id:req.params.id,

            departement:req.departementId

        });


        if(!current){
            return res.status(404).json({
                message:"Séance introuvable"
            });
        }

        const editablePlanning = await getEditablePlanning(
            current,
            req.departementId
        );

        if(!editablePlanning){
            return res.status(409).json({
                message:"Le planning est archivé. Ses séances ne peuvent plus être supprimées."
            });
        }

        const deleted =

        await Seance.findOneAndDelete({

            _id:req.params.id,

            departement:req.departementId

        });





        if(!deleted){


            return res.status(404).json({

                message:
                "Séance introuvable"

            });


        }





        await planningService.refreshPlanningProgress(
            current.planning
        );

        res.json({

            message:
            "Séance supprimée"

        });




    }
    catch(error){


        res.status(500).json({

            message:error.message

        });


    }


};
