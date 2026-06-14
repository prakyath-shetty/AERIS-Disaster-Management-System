import mongoose, { Document, Schema } from "mongoose";
const UserSchema = new Schema({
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
    language: {
        type: String,
        enum: ["en", "kn", "hi"],
        default: "en",
    },
}, {
    timestamps: true,
});
const User = mongoose.model("User", UserSchema);
export default User;
//# sourceMappingURL=User.js.map