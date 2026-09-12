import User from "../models/User.js";
export async function assignAuthority(disasterType:string){
    let department = "disaster";

    switch(disasterType.toLowerCase()){
        case"fire":
           department = "fire";
           break;

            
           case "medical":
             department= "medical";
             break;
             
             case "accident":
             case"crime":
             department = "police";
             break;

             case "flood":
             case "earthquake":
             case "landslide":
             case "cyclone":
                department = "disaster";
                break;

             default:
                department= "disaster";
    }

           const authority = await User.findOne({
            role:"authority",
            department,
            availability:true,
           });


    return authority;
}