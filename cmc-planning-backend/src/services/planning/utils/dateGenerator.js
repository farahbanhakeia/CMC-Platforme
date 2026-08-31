function generateSemesterDates(
    startDate,
    weeks
){


    const dates=[];


    for(let i=0;i<weeks;i++){


        const d=new Date(startDate);


        d.setDate(
            d.getDate()+i*7
        );


        dates.push(d);


    }


    return dates;

}



module.exports={
    generateSemesterDates
};