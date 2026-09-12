import mongoose, { Document, Schema,Types } from "mongoose";

export interface IUser extends Document {
  _id:Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  password: string;
  role: "citizen" | "authority" | "admin";
  language: string;
  createdAt: Date;
  department?:"fire"|"police"|"medical"|"disaster";
  latitude?:number;
  longitude?:number;
  availability?:boolean;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
    },

    email: {
      type: String,
      lowercase: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: {
      type: String,
      enum: ["citizen", "authority", "admin"],
      default: "citizen",
    },
    department:{
      type:String,
      enum:["fire","police","medical","disaster"],
      required:false,
        default:undefined,
      },
    latitude:{
      type:Number,
      default : null
    },
    longitude:{
      type:Number,
      default:null

    },
    availability:{
      type:Boolean,
      default:true
    },

language: {
  type: String,
  enum: ["en", "kn", "hi"],
  default: "en",
},

  },
  {
    timestamps: true,
  }
);

const User = mongoose.model<IUser>("User", UserSchema);

export default User;