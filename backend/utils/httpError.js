// throw httpError(404, "Student not found")
const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });
export default httpError;
