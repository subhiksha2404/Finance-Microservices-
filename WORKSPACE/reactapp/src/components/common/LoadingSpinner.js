import './LoadingSpinner.css';

const LoadingSpinner = ({ size = 'md', full = false }) => {
    const sizeClass = size === 'sm' ? 'spinner-sm' : size === 'lg' ? 'spinner-lg' : '';

    const spinner = (
        <div className={`spinner ${sizeClass}`}>
            <div className="spinner-inner"></div>
        </div>
    );

    if (full) {
        return (
            <div className="spinner-overlay">
                {spinner}
            </div>
        );
    }

    return spinner;
};

export default LoadingSpinner;