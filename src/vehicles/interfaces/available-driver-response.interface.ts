export interface AvailableDriverResponse {
  uuid: string;
  username: string;
  person: {
    firstName: string;
    middleName: string | null;
    lastName: string;
  };
}
