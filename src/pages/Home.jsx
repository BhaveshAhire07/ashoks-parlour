import React from 'react';
import Hero from '../components/Hero';
import Services from '../components/Services';
import About from '../components/About';
import Testimonials from '../components/Testimonials';

const Home = ({ onOpenBooking }) => {
    return (
        <>
            <Hero onOpenBooking={onOpenBooking} />
            <Services onOpenBooking={onOpenBooking} />
            <About />
            <Testimonials />
        </>
    );
};

export default Home;
