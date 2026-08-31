import axios from "../api/axios";



// =====================================================
// PLANNING
// =====================================================


// GET /api/planning

export const getPlanning = async(planningId)=>{


    try{


        const response =
        await axios.get(
            "/planning",
            planningId ? { params: { planningId } } : undefined
        );


        return response.data;


    }
    catch(error){


        console.error(
            "GET PLANNING ERROR :",
            error
        );


        throw error;


    }


};








// =====================================================
// GENERER PLANNING
// POST /api/planning/generate
//
// body:
// {
//    dateDebut:"2026-09-01"
// }
// =====================================================


export const generatePlanning = async(
    dateDebut="2026-09-01",
    selection=[]
)=>{


    try{


        const response =
        await axios.post(

            "/planning/generate",

            {
                dateDebut,
                selection
            }

        );



        return response.data;



    }
    catch(error){


        console.error(
            "GENERATE PLANNING ERROR :",
            error
        );


        throw error;


    }


};









// =====================================================
// PROGRESSION
// GET /api/planning/progression
// =====================================================


export const getProgression = async(semaine, planningId)=>{


    try{


        const response =
        await axios.get(
            "/planning/progression",
            {
                params: {
                    ...(Number.isInteger(semaine) ? { semaine } : {}),
                    ...(planningId ? { planningId } : {})
                }
            }
        );



        return response.data;


    }
    catch(error){


        console.error(
            "GET PROGRESSION ERROR :",
            error
        );


        throw error;


    }


};









// =====================================================
// SEANCES
// =====================================================


// Modifier séance

export const updateSeance = async(
    id,
    data
)=>{


    try{


        const response =
        await axios.put(

            `/seances/${id}`,

            data

        );



        return response.data;



    }
    catch(error){


        console.error(
            "UPDATE SEANCE ERROR :",
            error
        );


        throw error;


    }


};








// Supprimer séance


export const deleteSeance = async(id)=>{


    try{


        const response =
        await axios.delete(

            `/seances/${id}`

        );


        return response.data;



    }
    catch(error){


        console.error(
            "DELETE SEANCE ERROR :",
            error
        );


        throw error;


    }


};









// =====================================================
// GROUPES
// =====================================================


export const getGroups = async()=>{


    try{


        const response =
        await axios.get(

            "/groupes"

        );


        return response.data;



    }
    catch(error){


        console.error(
            "GET GROUPES ERROR :",
            error
        );


        throw error;


    }


};









// =====================================================
// FORMATEURS
// =====================================================


export const getTeachers = async()=>{


    try{


        const response =
        await axios.get(

            "/formateurs"

        );


        return response.data;



    }
    catch(error){


        console.error(
            "GET FORMATEURS ERROR :",
            error
        );


        throw error;


    }


};









// =====================================================
// SALLES
// =====================================================


export const getRooms = async()=>{


    try{


        const response =
        await axios.get(

            "/salles"

        );


        return response.data;



    }
    catch(error){


        console.error(
            "GET SALLES ERROR :",
            error
        );


        throw error;


    }


};




// Mettre à jour uniquement l'état pédagogique d'une séance.
// Une séance planifiée ne réduit jamais le volume restant : elle doit être
// explicitement marquée comme réalisée.
export const updateSeanceStatus = async(id, etat)=>{

    try{

        const response =
        await axios.patch(

            `/seances/${id}/status`,

            { etat }

        );


        return response.data;


    }
    catch(error){

        console.error(
            "UPDATE SEANCE STATUS ERROR :",
            error
        );


        throw error;


    }


};




// Etat du planning actif et droit de régénération
export const getPlanningStatus = async()=>{


    try{


        const response =
        await axios.get("/planning/status");


        return response.data;


    }
    catch(error){


        console.error("GET PLANNING STATUS ERROR :",error);


        throw error;


    }


};

export const getActivePlannings = async () => {
    const response = await axios.get("/planning/active");
    return response.data;
};

export const validatePlanning = async (id) => (await axios.get(`/planning/${id}/validate`)).data;

// Activation d'un brouillon.
// Le backend attend explicitement le champ booléen `allowWarnings` dans le corps
// de la requête : lorsqu'il vaut true, l'utilisateur confirme les avertissements
// non bloquants (HTTP 409 code VALIDATION_WARNINGS). Les conflits réellement
// bloquants (VALIDATION_FAILED) ne sont jamais contournés par ce paramètre.
export const activatePlanning = async (id, { allowWarnings = false } = {}) =>
  (await axios.post(`/planning/${id}/activate`, { allowWarnings })).data;
export const downloadPlanningExcel = async (id) => (await axios.get(`/planning/${id}/export.xlsx`, { responseType: "blob" })).data;

// Brouillons disponibles avant leur publication. Ils peuvent être visualisés
// dans le calendrier, mais restent non modifiables.
export const getPlanningDrafts = async()=>{
    const response = await axios.get("/planning/drafts");
    return response.data;
};

export const getPlanningDashboard = async()=>{
    const response = await axios.get("/planning/dashboard");
    return response.data;
};




// Historique des plannings archivés
export const getPlanningArchives = async()=>{


    try{


        const response =
        await axios.get("/planning/archives");



        return response.data;



    }
    catch(error){


        console.error("GET PLANNING ARCHIVES ERROR :",error);


        throw error;


    }


};




export const getArchivedPlanning = async(id)=>{


    try{


        const response =
        await axios.get(`/planning/archives/${id}`);


        return response.data;


    }
    catch(error){


        console.error("GET ARCHIVED PLANNING ERROR :",error);


        throw error;


    }


};






// =====================================================
// SUPPRIMER LE PLANNING DU DEPARTEMENT COURANT
// DELETE /api/planning/clean
// =====================================================

export const clearPlanning = async()=>{


    try{


        const response =
        await axios.delete(

            "/planning/clean"

        );



        return response.data;



    }
    catch(error){


        console.error(
            "CLEAR PLANNING ERROR :",
            error
        );


        throw error;


    }


};
