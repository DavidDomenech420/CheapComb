import {View, Text, StyleSheet, FlatList, LayoutAnimation, ActivityIndicator, ToastAndroid, ScrollView, TouchableOpacity} from 'react-native'
import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Ionicons } from '@expo/vector-icons';

import * as Location from 'expo-location';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

import { Colores } from "../src/theme";

import TarjetaGasolinera  from "../components/tarjetaGasolinera";

export default function PantallaInicio() {
    const [gasolinerasCercanas, setGasolinerasCercanas] = useState([]);
    const [gasolinerasFavoritas, setGasolinerasFavoritas] = useState([])
    const [cargandoDatos, setCargandoDatos] = useState(true)
    const [latitudUsuario, setLatitudUsuario] = useState(0)
    const [longitudUsuario, setLongitudUsuario] = useState(0)
    const [orden, setOrden] = useState("mix")


    // Guardamos el ID de la tarjeta que esta abierta actualmente
    const [idGasolineraAbierta, setIdGasolineraAbierta] = useState(null);

    const [relojJefe, setRelojJefe] = useState(Date.now());

    // Variables para aumentar tamaño lista
    const [salto, setSalto] = useState(0)
    const [cargarMas, setCargarMas] = useState(false)

    useFocusEffect(
        useCallback(() => {
            const obtenerGasolinerasFav = async () => {
                // Queremos las favoritas para poner la estrella a las gasolineras favoritas y poder diferenciarlas
                try {
                    const idUsuario = Application.getAndroidId()
                    const gasolinerasFavoritasRaw = await fetch(`https://cheapcombapi.duckdns.org/favoritos/${idUsuario}?tiempo=${Date.now()}`);
                    const favoritos = await gasolinerasFavoritasRaw.json()
                    setGasolinerasFavoritas(favoritos)
                    setRelojJefe(Date.now())
                    
                } catch (error) {
                    console.error("Ha habido un error descargando los datos de la API: " + error);
                }
            }

            obtenerGasolinerasFav()
        }, [])
    )

    // UseEffect inicial al entrar a la pantalla
    useEffect(() => {
        
        let suscripcionRadar = null; // Variable para guardar la conexion con el radar



        const obtenerPermisoYUbicacion = async () => {
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();

                if (status !== 'granted') {
                    console.log("Se ha denegado el permiso para la ubicacion");
                    setCargandoDatos(false);
                    return;
                }

                suscripcionRadar = await Location.watchPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                    distanceInterval: 500,
                    timeInterval: 60000,
                },
                // Funcion que se llama cada vez que actualizamos radar
                (ubicacionActualizada) => {
                    setLatitudUsuario(ubicacionActualizada.coords.latitude)
                    setLongitudUsuario(ubicacionActualizada.coords.longitude)
                    obtenerGasolineras(ubicacionActualizada.coords.latitude, ubicacionActualizada.coords.longitude, true)
                }
                
                )
                registrarNotificaciones();
            } catch (error) {
                
            }
        }

        const registrarNotificaciones = async () => {
            if (!Device.isDevice) {
                console.error("Es necesario usar la aplicacion en un movil fisico y no un emulador");
                return
            }
            let estadoActual = await Notifications.getPermissionsAsync();

            if (!estadoActual.granted) {
                estadoActual = await Notifications.requestPermissionsAsync();
            }
            if (estadoActual.granted) {
                const tokenUsuario = (await Notifications.getExpoPushTokenAsync()).data;
                const idUsuario = Application.getAndroidId()
                const crearDisp = {
                    "token": tokenUsuario,
                    "id_usuario": idUsuario
                }
                const respuesta = await fetch(`https://cheapcombapi.duckdns.org/dispositivo/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(crearDisp)
                });
    
                if (!respuesta.ok) {
                    ToastAndroid.show(`Error en la respuesta de la API: ${respuesta.status}`, ToastAndroid.SHORT)
                }

                
            }

        }
        obtenerPermisoYUbicacion()

        // React ejecuta el return justo antes de destruir el componente.

        return () => {
            if (suscripcionRadar) {
                suscripcionRadar.remove()
            }
        }
    }, [])

    useEffect(() => {
        const modificarOrdenLista = () => {
            setGasolinerasCercanas([])
            setSalto(0)
            obtenerGasolineras(latitudUsuario, longitudUsuario, true)
        }

        modificarOrdenLista()
    }, [orden])

    const obtenerGasolineras = async (latitud, longitud, esCargaInicial = false) => {
        if (cargarMas) {
            return
        }

        const skipActual = esCargaInicial ? 0 : salto;

        if (!esCargaInicial) {
            setCargarMas(true)
        }
        try {                
            const respuesta = await fetch(`https://cheapcombapi.duckdns.org/gasolineras/?latitud_usuario=${latitud}&longitud_usuario=${longitud}&skip=${skipActual}&limit=10&orden=${orden}`);
            const datosMaquetados = await respuesta.json()
            
            if (esCargaInicial) {
                setGasolinerasCercanas(datosMaquetados)
            } else {
                setGasolinerasCercanas(estadoAnterior => {
                    // Filtramos los datos nuevos: solo dejamos pasar los que NO tengan un ID que ya exista en la pantalla
                    const gasolinerasFiltradas = datosMaquetados.filter(
                        gasolineraNueva => !estadoAnterior.some(gasolineraExistente => gasolineraExistente.id === gasolineraNueva.id)
                    );
                    
                    // Concatenamos los datos limpios
                    return [...estadoAnterior, ...gasolinerasFiltradas];
                });
            }

            setSalto(skipActual + 10)
            


        } catch (error) {
            console.error("Ha habido un error descargando los datos de la API: " + error);
            
        } finally {
            setCargandoDatos(false)
            setCargarMas(false)
        }

    }

    const manejarAbrirGasolinera = (id) => {
        // Preparamos la animacion
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

        if (idGasolineraAbierta === id) {
            setIdGasolineraAbierta(null);
        }
        else {
            setIdGasolineraAbierta(id);
        }
    }

    const pintarGasolinera = ({item}) => (
        <TarjetaGasolinera 
            datosGasolinera={item}
            abierta={idGasolineraAbierta === item.id}
            alternarDesplegable={() => manejarAbrirGasolinera(item.id)
            }
            gasolineraFav={gasolinerasFavoritas.some((favorito) => favorito.id == item.id)}
            paginaFavorito={false}
            actualizacion={relojJefe}
        />
    )

    const MensajeListaVacia = () => (
        <View style={estilos.contenedorVacio}>
            <Ionicons name="search-outline" size={60} color={Colores.textoOscuro} />
            <Text style={estilos.titulo}>No hay gasolineras cercanas en este momento.</Text>
        </View>
    );

    if (cargandoDatos) {
        return (
            <View style={estilos.contenedor}>
                <ActivityIndicator size="large" color="#2e7d32" />
                <Text style={estilos.titulo}>Buscando Gasolineras...</Text>
            </View>
        );
    }
    
    return (
        // View es el contenedor general de toda la aplicacion
        <View style={estilos.contenedor}>
            <View style={estilos.contenedorFiltros}>
                <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false} 
                    contentContainerStyle={estilos.scrollFiltros}
                >
                    {/* Píldora: Precio */}
                    <TouchableOpacity 
                        style={[estilos.pildora, orden === 'precio' && estilos.pildoraActiva]}
                        onPress={() => setOrden('precio')}
                    >
                        <Ionicons name="cash-outline" size={16} color={Colores.textoClaro} />
                        <Text style={[estilos.textoPildora, orden === 'precio' && estilos.textoPildoraActivo]}>
                            Más barato
                        </Text>
                    </TouchableOpacity>

                    {/* Píldora: Distancia */}
                    <TouchableOpacity 
                        style={[estilos.pildora, orden === 'distancia' && estilos.pildoraActiva]}
                        onPress={() => setOrden('distancia')}
                    >
                        <Ionicons name="location-outline" size={16} color={Colores.textoClaro} />
                        <Text style={[estilos.textoPildora, orden === 'distancia' && estilos.textoPildoraActivo]}>
                            Más cercano
                        </Text>
                    </TouchableOpacity>

                    {/* Píldora: Mix (Recomendado) */}
                    <TouchableOpacity 
                        style={[estilos.pildora, orden === 'mix' && estilos.pildoraActiva]}
                        onPress={() => setOrden('mix')}
                    >
                        <Ionicons name="star-outline" size={16} color={Colores.textoClaro} />
                        <Text style={[estilos.textoPildora, orden === 'mix' && estilos.textoPildoraActivo]}>
                            Recomendado
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>
            <FlatList 
                data={gasolinerasCercanas} 
                keyExtractor={(item) => item.id} 
                renderItem={pintarGasolinera} 
                extraData={relojJefe}
                ListEmptyComponent={MensajeListaVacia}
                onEndReached={() => obtenerGasolineras(latitudUsuario, longitudUsuario, false)}
                onEndReachedThreshold={0.5}
                style={{flex: 1}} 
            />
        </View>
    );
}

const estilos = StyleSheet.create({
    contenedor: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colores.fondo
    },
    contenedorVacio: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100, // Lo empuja un poco hacia el centro real de la pantalla
        paddingHorizontal: 30,
    },
    titulo: {
        color: Colores.textoClaro,
        fontSize: 20,
        fontWeight: 'bold'
    },
    contenedorFiltros: {
        margin: 5,
        paddingVertical: 10,
        borderBottomWidth: 2,
        borderBottomColor: Colores.bordeTargeta,
        maxHeight: 60,
    },
    scrollFiltros: {
        paddingHorizontal: 15, // Da un margen inicial y final al deslizar
        gap: 10, // Separación entre las píldoras
    },
    pildora: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colores.fondo, // Color gris claro de fondo inactivo
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20, // Hace que los bordes sean totalmente redondeados
        borderWidth: 2,
        borderColor: Colores.bordeTargeta,
    },
    pildoraActiva: {
        backgroundColor: Colores.fondoPastilla, // Usa el color principal de tu app (Colores.principal)
        borderColor: Colores.bordeTargeta,
    },
    textoPildora: {
        marginLeft: 6,
        fontSize: 14,
        color: Colores.textoClaro,
        fontWeight: '500',
    },
    textoPildoraActivo: {
        color: Colores.textoClaro,
        fontWeight: 'bold',
    }
});