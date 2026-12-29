import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
    roomId: {
        type: String,
        required: true,
        unique: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

    participants: {
        type: [String],
        default: []
    },

    language: {
        type: String,
        default: "cpp"
    }
});

const Room = mongoose.model("Room", roomSchema);

export default Room;
