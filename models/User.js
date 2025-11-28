const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, trim: true },
    prenom: { type: String, required: true, trim: true },
    email: { 
      type: String, 
      required: true, 
      unique: true, 
      trim: true,
      match: [/.+\@.+\..+/, "Veuillez entrer une adresse email valide"]
    },

    avancement: [{
      moduleId: { type: mongoose.Schema.Types.ObjectId, ref: "Module" },
      max: { type: Boolean, default: false },
      lecons: [{
        leconId: { type: mongoose.Schema.Types.ObjectId, ref: "Lecon" },
        progres: { type: Number, default: 0 } // Indique le pourcentage d'avancement
      }],
     
    }],

    evaluation : [{
      FormationId: { type: mongoose.Schema.Types.ObjectId, ref: "Formation" },
      quizes: [{
        quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz"},
        evaluations: { type: Number, default: 0, min: 0, max: 100 } 
      }]

    }],
    
    password: { 
      type: String, 
      required: true,
      minlength: 8
    },
    role: { 
      type: String, 
      enum: ["administrateur", "formateur", "apprenant", "partenaire"], 
      default: "apprenant" 
    },
    departement: { 
      type: String, 
      enum: ["Terre et Biodiversité", "Eau", "VP", "Climat"], 
      default: "apprenant" 
    },
    Langue: { 
      type: String, 
      enum: ["Fr", "En"], 
      default: "Fr" 
    },
    photo: { type: String },
    phone: { type: String },
    organisation: { type: String , default : "Observatoire du Sahara et du Sahel" },
    poste: { type: String },
    adresse: { type: String },
    isActive: { type: Boolean, default: true } ,
    resetToken : {type :String },
    resetTokenExpire: { type: Date }
  },

  
  { timestamps: true }
);

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});


UserSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};


module.exports = mongoose.model("User", UserSchema);
