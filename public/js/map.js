            mapboxgl.accessToken =mapToken;

            const map = new mapboxgl.Map({
            container: 'map', // container ID
            center:listing.geometry.coordinates, //generally first lat,lng comes but in this  we fist lng,latmap 
            // starting position [lng, lat]. Note that lat must be set between -90 and 90
            style:"mapbox://styles/mapbox/streets-v12",
            zoom: 9 // starting zoom
            });
            
            console.log(listing.geometry.coordinates);

          

        const marker = new mapboxgl.Marker({color:"red"})
        .setLngLat(listing.geometry.coordinates)//listing.geometry.co-ordinates
        .setPopup(new mapboxgl.Popup({offset: 25})
        .setHTML(`<h4> ${listing.title} </h4> <p>Exact Location will be Provided after booking</p>`))
        .addTo(map)
        .togglePopup();


        // just change the coordinates
        //  const marker2 = new mapboxgl.Marker({color:"red"})
        // .setLngLat(listing.geometry.coordinates)//listing.geometry.co-ordinates
        // .setPopup(new mapboxgl.Popup({offset: 25})
        // .setHTML(`<h4> ${listing.title} </h4> <p>Exact Location will be Provided after booking</p>`))
        // .addTo(map)
        // .togglePopup();