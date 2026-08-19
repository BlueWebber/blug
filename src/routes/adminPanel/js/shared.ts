const getFormData = <T>(elem: HTMLFormElement): Record<string, T> => {
    return Object.fromEntries((new FormData(elem)).entries()) as Record<string, T>;
}

export {getFormData}