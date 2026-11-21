import { useState, type ChangeEvent, type FormEvent} from "react";

export type Credenciales={
    usuario: string;
    password: string;
};
type Errores = Partial<Record<keyof Credenciales, string>>;
export function validarcredenciales(datos: Credenciales):Errores{
    const errores: Errores = {}; 
    const usuario = datos.usuario.trim(); 
    
    if (usuario.length === 0) {
        errores.usuario = "El usuario es obligatorio";
    } else if (usuario.length < 3) {
        errores.usuario = "El usuario debe tener al menos 3 caracteres";
    }else if (!/^[a-zA-Z0-9_]+$/.test(usuario)){
        errores.usuario = "El usuario solo puede contener letras, números y guiones bajos";
    }

    if (datos.password.length === 0) {
        errores.password = "La contraseña es obligatoria";
    } else if (datos.password.length < 6) {
        errores.password = "La contraseña debe tener al menos 6 caracteres";
    }

    return errores;
}
type LoginProps = {
    onLogin: (usuario: string) => void;
};
export default function Login({ onLogin }: LoginProps) {
    const [datos, setDatos] = useState<Credenciales>({ usuario: "", password: "" });
    const [errores, setErrores] = useState<Errores>({});
    const [enviado, setEnviado] = useState(false);
    
    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setDatos((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const erroresNuevos = validarcredenciales(datos);
        setErrores(erroresNuevos);
        
        if (Object.keys(erroresNuevos).length > 0) return;
        fetch("/back_de_HK/demo/src/main/java/com/example/demo/controller/LoginController.java", {})}
}
