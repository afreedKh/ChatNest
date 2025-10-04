import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { BASEURL } from "../../utils/BaseURL";
import type IUser from "../../types/userData";

interface IInitialState {
  loading: boolean;
  user: IUser | null;
  error: null | string;
}

const initialState: IInitialState = {
  loading: false,
  user: null,
  error: null,
};

export const loginUser = createAsyncThunk(
  "auth/login",
  async (formData: IUser, thunkAPI) => {
    try {
      const res = await axios.post(`${BASEURL}/auth/login`, formData, {
        withCredentials: true,
      });
      return res.data.user;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response.data.message);
    }
  }
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async (formData: IUser, thunkAPI) => {
    try {
      const res = await axios.post(`${BASEURL}/auth/register`, formData, {
        withCredentials: true,
      });
      return res.data.newUser;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response.data.message);
    }
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, thunkAPI) => {
    try {
      const res = await axios.post(
        `${BASEURL}/auth/logout`,
        {},
        { withCredentials: true }
      );
      return res.data.user;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response.data.message);
    }
  }
);

export const homePage = createAsyncThunk("auth/home", async (_, thunkAPI) => {
  try {
    const res = await axios.get(`${BASEURL}/auth/home`, {
      withCredentials: true,
    });
    return res.data.user;
  } catch (error: any) {
    return thunkAPI.rejectWithValue(error.response.data.message);
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        (state.loading = true), (state.error = null);
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(registerUser.pending, (state) => {
        (state.loading = true), (state.error = null);
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;        
        state.user = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(homePage.pending, (state) => {
        (state.loading = true), (state.error = null);
      })
      .addCase(homePage.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(homePage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(logoutUser.pending, (state) => {
        (state.loading = true), (state.error = null);
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export default authSlice.reducer;
