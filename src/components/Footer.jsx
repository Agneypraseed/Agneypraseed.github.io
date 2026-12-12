const Footer = ({ darkMode, isHomePage }) => {
    const currentYear = new Date().getFullYear();
    
    const lightColor = isHomePage ? "#57534e" : "rgba(0, 0, 0, 0.45)";

    return (
        <footer style={{
            textAlign: "center",
            padding: "1.5rem",
            backgroundColor: "transparent",
            color: darkMode ? "rgba(255, 255, 255, 0.6)" : lightColor,
            fontSize: "0.9rem",
            transition: "all 0.3s ease",
        }}>
            © {currentYear} Agney
        </footer>
    );
};

export default Footer;
