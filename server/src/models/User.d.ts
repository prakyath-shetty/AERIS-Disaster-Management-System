import mongoose, { Document } from "mongoose";
export interface IUser extends Document {
    name: string;
    phone: string;
    email?: string;
    password: string;
    role: "citizen" | "authority" | "admin";
    language: string;
    createdAt: Date;
}
declare const User: mongoose.Model<IUser, {}, {}, {}, mongoose.Document<unknown, {}, IUser, {}, {}> & IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default User;
//# sourceMappingURL=User.d.ts.map