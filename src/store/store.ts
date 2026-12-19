import { configureStore } from "@reduxjs/toolkit";
import commandesReducer from "./commandesSlice";

export const store = configureStore({
  reducer: {
    commandes: commandesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
