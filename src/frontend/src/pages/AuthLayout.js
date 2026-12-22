import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { Beer, Cutlery, Lemonade, Pizza } from '../table/dishes';
import './Auth.css';

function AuthLayout({ title, children }) {
    return (
        <div className="auth">
            <div className="auth-form">
                <Link to="/" aria-label="SplitMate, prima pagină"><Logo /></Link>
                <main>
                    <h1>{title}</h1>
                    {children}
                </main>
            </div>
            <div className="cloth auth-table" aria-hidden="true">
                <div className="auth-pizza"><Pizza /></div>
                <div className="auth-beer"><Beer /></div>
                <div className="auth-lemonade"><Lemonade /></div>
                <div className="auth-cutlery"><Cutlery /></div>
            </div>
        </div>
    );
}

export default AuthLayout;
